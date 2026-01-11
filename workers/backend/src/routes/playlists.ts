import { authenticateRequest } from "./auth";
import { error, json } from "../utils/response";
import type { Env } from "../types";

type PlaylistRecord = {
  id: string;
  ownerId: string;
  name: string;
  isActive: number;
  createdAt: string;
  updatedAt: string;
};

type PlaylistItemRecord = {
  id: string;
  playlistId: string;
  mediaId: string;
  durationSeconds: number;
  order: number;
  createdAt: string;
  updatedAt: string;
};

export function registerPlaylistRoutes(router: any) {
  router.post("/playlists", async (request: Request, env: Env) => {
    const session = await authenticateRequest(request, env);
    if (!session) {
      return error("Unauthorized", 401);
    }

    const body = (await request.json().catch(() => null)) as
      | { name?: string; items?: Array<{ mediaId: string; durationSeconds: number }> }
      | null;
    if (!body?.name) {
      return error("Playlist name required", 400);
    }

    const playlistId = crypto.randomUUID();
    const now = new Date().toISOString();

    await env.DB.prepare(
      "INSERT INTO playlists (id, owner_id, name, is_active, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)"
    )
      .bind(playlistId, session.userId, body.name, 1, now, now)
      .run();

    if (Array.isArray(body.items) && body.items.length > 0) {
      const insert = env.DB.prepare(
        "INSERT INTO playlist_items (id, playlist_id, media_id, duration_seconds, position, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)"
      );

      for (const [index, item] of body.items.entries()) {
        await insert
          .bind(crypto.randomUUID(), playlistId, item.mediaId, item.durationSeconds, index, now, now)
          .run();
      }
    }

    await notifyPlaylistChange(env, session.userId, playlistId, now);

    return json({ id: playlistId, name: body.name, isActive: true }, { status: 201 });
  });

  router.get("/playlists", async (request: Request, env: Env) => {
    const session = await authenticateRequest(request, env);
    if (!session) {
      return error("Unauthorized", 401);
    }

    const playlists = await env.DB.prepare(
      "SELECT id, owner_id AS ownerId, name, is_active AS isActive, created_at AS createdAt, updated_at AS updatedAt FROM playlists WHERE owner_id = ? ORDER BY updated_at DESC"
    )
      .bind(session.userId)
      .all<PlaylistRecord>();

    return json(
      playlists.results?.map((playlist) => ({
        ...playlist,
        isActive: playlist.isActive === 1
      })) ?? []
    );
  });

  router.get("/playlists/:id", async (request: Request, env: Env) => {
    const session = await authenticateRequest(request, env);
    if (!session) {
      return error("Unauthorized", 401);
    }

    const { id } = (request as any).params as { id: string };

    const playlist = await env.DB.prepare(
      "SELECT id, owner_id AS ownerId, name, is_active AS isActive, created_at AS createdAt, updated_at AS updatedAt FROM playlists WHERE owner_id = ? AND id = ?"
    )
      .bind(session.userId, id)
      .first<PlaylistRecord | null>();

    if (!playlist) {
      return error("Not found", 404);
    }

    const items = await env.DB.prepare(
      "SELECT id, playlist_id AS playlistId, media_id AS mediaId, duration_seconds AS durationSeconds, position AS `order`, created_at AS createdAt, updated_at AS updatedAt FROM playlist_items WHERE playlist_id = ? ORDER BY position ASC"
    )
      .bind(id)
      .all<PlaylistItemRecord>();

    return json({ ...playlist, isActive: playlist.isActive === 1, items: items.results ?? [] });
  });

  router.patch("/playlists/:id", async (request: Request, env: Env) => {
    const session = await authenticateRequest(request, env);
    if (!session) {
      return error("Unauthorized", 401);
    }

    const { id } = (request as any).params as { id: string };
    const payload = (await request.json().catch(() => null)) as
      | { name?: string; isActive?: boolean }
      | null;

    if (!payload || (!payload.name && typeof payload.isActive !== "boolean")) {
      return error("Nothing to update", 400);
    }

    const updates: string[] = [];
    const bindings: Array<string | number> = [];

    if (payload.name) {
      updates.push("name = ?");
      bindings.push(payload.name.trim());
    }

    if (typeof payload.isActive === "boolean") {
      updates.push("is_active = ?");
      bindings.push(payload.isActive ? 1 : 0);
    }

    const now = new Date().toISOString();
    updates.push("updated_at = ?");
    bindings.push(now);

    const result = await env.DB.prepare(
      `UPDATE playlists SET ${updates.join(', ')} WHERE owner_id = ? AND id = ?`
    )
      .bind(...bindings, session.userId, id)
      .run();

    if (!result.success || result.meta.changes === 0) {
      return error("Playlist not found", 404);
    }

    await notifyPlaylistChange(env, session.userId, id, now);

    return json({ ok: true, updatedAt: now });
  });

  router.delete("/playlists/:id", async (request: Request, env: Env) => {
    const session = await authenticateRequest(request, env);
    if (!session) {
      return error("Unauthorized", 401);
    }

    const { id } = (request as any).params as { id: string };

    const result = await env.DB.prepare(
      "DELETE FROM playlists WHERE owner_id = ? AND id = ?"
    )
      .bind(session.userId, id)
      .run();

    if (!result.success || result.meta.changes === 0) {
      return error("Playlist not found", 404);
    }

    const now = new Date().toISOString();
    await notifyPlaylistChange(env, session.userId, id, now);

    return json({ status: "deleted" });
  });

  router.post("/playlists/:id/items", async (request: Request, env: Env) => {
    const session = await authenticateRequest(request, env);
    if (!session) {
      return error("Unauthorized", 401);
    }

    const { id } = (request as any).params as { id: string };
    const payload = (await request.json().catch(() => null)) as
      | { mediaId?: string; durationSeconds?: number; position?: number }
      | null;

    if (!payload?.mediaId) {
      return error("mediaId is required", 400);
    }

    const playlist = await env.DB.prepare(
      "SELECT id FROM playlists WHERE owner_id = ? AND id = ?"
    )
      .bind(session.userId, id)
      .first<{ id: string } | null>();

    if (!playlist) {
      return error("Playlist not found", 404);
    }

    const itemCountRow = await env.DB.prepare(
      "SELECT COUNT(*) AS count FROM playlist_items WHERE playlist_id = ?"
    )
      .bind(id)
      .first<{ count: number }>();

    const currentCount = itemCountRow?.count ?? 0;
    const desiredPosition = payload.position ?? currentCount;
    const position = Math.max(0, Math.min(desiredPosition, currentCount));
    const now = new Date().toISOString();
    const itemId = crypto.randomUUID();

    await env.DB.prepare(
      "UPDATE playlist_items SET position = position + 1 WHERE playlist_id = ? AND position >= ?"
    )
      .bind(id, position)
      .run();

    await env.DB.prepare(
      "INSERT INTO playlist_items (id, playlist_id, media_id, duration_seconds, position, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)"
    )
      .bind(
        itemId,
        id,
        payload.mediaId,
        Math.max(5, payload.durationSeconds ?? 10),
        position,
        now,
        now
      )
      .run();

    await env.DB.prepare("UPDATE playlists SET updated_at = ? WHERE id = ?")
      .bind(now, id)
      .run();

    await notifyPlaylistChange(env, session.userId, id, now);

    return json({ id: itemId, position, createdAt: now });
  });

  router.delete("/playlists/:id/items/:itemId", async (request: Request, env: Env) => {
    const session = await authenticateRequest(request, env);
    if (!session) {
      return error("Unauthorized", 401);
    }

    const { id, itemId } = (request as any).params as { id: string; itemId: string };

    const item = await env.DB.prepare(
      "SELECT playlist_id AS playlistId, position FROM playlist_items WHERE id = ?"
    )
      .bind(itemId)
      .first<{ playlistId: string; position: number } | null>();

    if (!item || item.playlistId !== id) {
      return error("Item not found", 404);
    }

    const playlist = await env.DB.prepare(
      "SELECT id FROM playlists WHERE owner_id = ? AND id = ?"
    )
      .bind(session.userId, id)
      .first<{ id: string } | null>();

    if (!playlist) {
      return error("Playlist not found", 404);
    }

    await env.DB.prepare("DELETE FROM playlist_items WHERE id = ?")
      .bind(itemId)
      .run();

    await env.DB.prepare(
      "UPDATE playlist_items SET position = position - 1 WHERE playlist_id = ? AND position > ?"
    )
      .bind(id, item.position)
      .run();

    const now = new Date().toISOString();
    await env.DB.prepare("UPDATE playlists SET updated_at = ? WHERE id = ?")
      .bind(now, id)
      .run();

    await notifyPlaylistChange(env, session.userId, id, now);

    return json({ status: "deleted" });
  });

}

async function notifyPlaylistChange(env: Env, ownerId: string, playlistId: string, timestamp: string) {
  if (env.PUBSUB) {
    await env.PUBSUB.send({
      type: "PLAYLIST_UPDATED",
      playlistId,
      userId: ownerId,
      timestamp
    });
  }

  const coordinatorId = env.deviceCoordinator.idFromName(ownerId);
  const stub = env.deviceCoordinator.get(coordinatorId);
  await stub.fetch("https://device-coordinator/notify", {
    method: "POST",
    body: JSON.stringify({ deviceId: "all", event: `PLAYLIST:${playlistId}:${timestamp}` })
  });
}

