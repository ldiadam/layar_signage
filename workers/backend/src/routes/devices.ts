import { authenticateRequest } from "./auth";
import { error, json } from "../utils/response";
import type { Env } from "../types";

type DeviceRecord = {
  id: string;
  name: string;
  authTokenHash: string;
  isActive: number;
  lastSeenAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export function registerDeviceRoutes(router: any) {
  router.get("/devices", async (request: Request, env: Env) => {
    const session = await authenticateRequest(request, env);
    if (!session || session.role !== "admin") {
      return error("Unauthorized", 401);
    }

    const devices = await env.DB.prepare(
      "SELECT id, name, auth_token_hash AS authTokenHash, is_active AS isActive, last_seen_at AS lastSeenAt, created_at AS createdAt, updated_at AS updatedAt FROM devices ORDER BY created_at DESC"
    )
      .all<DeviceRecord>();

    return json(
      devices.results?.map((device) => ({
        id: device.id,
        name: device.name,
        isActive: device.isActive === 1,
        lastSeenAt: device.lastSeenAt,
        createdAt: device.createdAt,
        updatedAt: device.updatedAt
      })) ?? []
    );
  });

  router.post("/devices/register", async (request: Request, env: Env) => {
    const session = await authenticateRequest(request, env);
    if (!session || session.role !== "admin") {
      return error("Unauthorized", 401);
    }

    const body = (await request.json().catch(() => null)) as
      | { name?: string; deviceId?: string; authToken?: string }
      | null;

    if (!body?.name) {
      return error("Device name required", 400);
    }

    const deviceId = body.deviceId ?? crypto.randomUUID();
    const authToken = body.authToken ?? crypto.randomUUID();
    const salt = crypto.randomUUID().replace(/-/g, "");
    const secret = `${salt}:${authToken}`;
    const secretDigest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(secret));
    const hashed = Array.from(new Uint8Array(secretDigest), (byte) => byte.toString(16).padStart(2, "0")).join("");

    const now = new Date().toISOString();
    await env.DB.prepare(
      "INSERT INTO devices (id, name, auth_token_hash, is_active, last_seen_at, created_at, updated_at) VALUES (?, ?, ?, 1, NULL, ?, ?)"
    )
      .bind(deviceId, body.name, `${salt}:${hashed}`, now, now)
      .run();

    return json({ deviceId, authToken }, { status: 201 });
  });

  router.patch("/devices/:id", async (request: Request, env: Env) => {
    const session = await authenticateRequest(request, env);
    if (!session || session.role !== "admin") {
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
    const bindings: Array<string | number | null> = [];

    if (payload.name) {
      updates.push("name = ?");
      bindings.push(payload.name.trim());
    }

    if (typeof payload.isActive === "boolean") {
      updates.push("is_active = ?");
      bindings.push(payload.isActive ? 1 : 0);
      if (!payload.isActive) {
        updates.push("last_seen_at = ?");
        bindings.push(null);
      }
    }

    const now = new Date().toISOString();
    updates.push("updated_at = ?");
    bindings.push(now);

    const result = await env.DB.prepare(
      `UPDATE devices SET ${updates.join(', ')} WHERE id = ?`
    )
      .bind(...bindings, id)
      .run();

    if (!result.success || result.meta.changes === 0) {
      return error("Device not found", 404);
    }

    return json({ ok: true, updatedAt: now });
  });

  router.delete("/devices/:id", async (request: Request, env: Env) => {
    const session = await authenticateRequest(request, env);
    if (!session || session.role !== "admin") {
      return error("Unauthorized", 401);
    }

    const { id } = (request as any).params as { id: string };

    const result = await env.DB.prepare("DELETE FROM devices WHERE id = ?")
      .bind(id)
      .run();

    if (!result.success || result.meta.changes === 0) {
      return error("Device not found", 404);
    }

    return json({ status: "deleted" });
  });

  router.post("/devices/heartbeat", async (request: Request, env: Env) => {
    const body = (await request.json().catch(() => null)) as
      | { deviceId?: string; authToken?: string; playlistId?: string }
      | null;

    if (!body?.deviceId || !body?.authToken) {
      return error("Missing device credentials", 400);
    }

    const device = await env.DB.prepare(
      "SELECT id, auth_token_hash AS authTokenHash FROM devices WHERE id = ? AND is_active = 1"
    )
      .bind(body.deviceId)
      .first<{ id: string; authTokenHash: string }>();

    if (!device || !(await verifyDeviceSecret(body.authToken, device.authTokenHash))) {
      return error("Invalid device", 401);
    }

    const now = new Date().toISOString();
    await env.DB.prepare("UPDATE devices SET last_seen_at = ?, updated_at = ? WHERE id = ?")
      .bind(now, now, device.id)
      .run();

    await env.DB.prepare(
      "INSERT INTO device_events (id, device_id, event_type, payload, created_at) VALUES (?, ?, ?, ?, ?)"
    )
      .bind(crypto.randomUUID(), device.id, "HEARTBEAT", JSON.stringify({ playlistId: body.playlistId }), now)
      .run();

    if (env.PUBSUB) {
      await env.PUBSUB.send({
        type: "HEARTBEAT",
        deviceId: device.id,
        timestamp: now,
        playlistId: body.playlistId
      });
    }

    return json({ ok: true });
  });

  router.get("/devices/:deviceId/playlist", async (request: Request, env: Env) => {
    const { deviceId } = (request as any).params as { deviceId: string };

    const device = await env.DB.prepare(
      "SELECT id, auth_token_hash AS authTokenHash FROM devices WHERE id = ? AND is_active = 1"
    )
      .bind(deviceId)
      .first<{ id: string; authTokenHash: string }>();

    if (!device) {
      return error("Device not registered", 404);
    }

    const authToken = request.headers.get("x-device-token");
    if (!authToken || !(await verifyDeviceSecret(authToken, device.authTokenHash))) {
      return error("Unauthorized", 401);
    }

    const nowIso = new Date().toISOString();
    const schedule = await env.DB.prepare(
      "SELECT s.playlist_id AS playlistId FROM schedules s WHERE s.device_id = ? AND s.start_at <= ? AND (s.end_at IS NULL OR s.end_at >= ?) ORDER BY s.start_at DESC LIMIT 1"
    )
      .bind(deviceId, nowIso, nowIso)
      .first<{ playlistId: string }>();

    if (!schedule) {
      return json({ playlist: null });
    }

    const playlist = await env.DB.prepare(
      "SELECT id, owner_id AS ownerId, name, is_active AS isActive, created_at AS createdAt, updated_at AS updatedAt FROM playlists WHERE id = ?"
    )
      .bind(schedule.playlistId)
      .first<any>();

    if (!playlist) {
      return json({ playlist: null });
    }

    const items = await env.DB.prepare(
      "SELECT id, playlist_id AS playlistId, media_id AS mediaId, duration_seconds AS durationSeconds, position AS `order`, created_at AS createdAt, updated_at AS UpdatedAt FROM playlist_items WHERE playlist_id = ? ORDER BY position ASC"
    )
      .bind(schedule.playlistId)
      .all<{ results: any[] }>();

    const itemResults = items.results ?? [];
    if (itemResults.length === 0) {
      return json({
        playlist: { ...playlist, isActive: playlist.isActive === 1, items: [] },
        media: {}
      });
    }

    const placeholders = itemResults.map(() => "?").join(",");
    const media = await env.DB.prepare(
      `SELECT id, owner_id AS ownerId, kind, filename, r2_key AS r2Key, content_type AS contentType, size_bytes AS sizeBytes, duration_seconds AS durationSeconds, created_at AS createdAt, updated_at AS updatedAt FROM media_assets WHERE id IN (${placeholders})`
    )
      .bind(...itemResults.map((item: any) => item.mediaId))
      .all<{ results: any[] }>();

    return json({
      playlist: {
        ...playlist,
        isActive: playlist.isActive === 1,
        items: itemResults
      },
      media: Object.fromEntries((media.results ?? []).map((asset: any) => [asset.id, asset]))
    });
  });
}

async function verifyDeviceSecret(token: string, stored: string) {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) {
    return false;
  }
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${salt}:${token}`));
  const computed = Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
  return computed === hash;
}
