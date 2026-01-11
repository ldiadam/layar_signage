import { json, error } from "../utils/response";
import type { Env } from "../types";
import { authenticateRequest } from "./auth";

export function registerDashboardRoutes(router: any) {
  router.get("/dashboard/summary", async (request: Request, env: Env) => {
    const session = await authenticateRequest(request, env);
    if (!session) {
      return error("Unauthorized", 401);
    }

    const playlists = await env.DB.prepare(
      "SELECT id, owner_id AS ownerId, name, is_active AS isActive, created_at AS createdAt, updated_at AS updatedAt FROM playlists WHERE owner_id = ? ORDER BY updated_at DESC"
    )
      .bind(session.userId)
      .all<{ id: string; ownerId: string; name: string; isActive: number; createdAt: string; updatedAt: string }>();

    const media = await env.DB.prepare(
      "SELECT id, owner_id AS ownerId, kind, filename, r2_key AS r2Key, content_type AS contentType, size_bytes AS sizeBytes, duration_seconds AS durationSeconds, created_at AS createdAt, updated_at AS updatedAt FROM media_assets WHERE owner_id = ? ORDER BY created_at DESC LIMIT 50"
    )
      .bind(session.userId)
      .all<{ id: string; ownerId: string; kind: string; filename: string; r2Key: string; contentType: string; sizeBytes: number; durationSeconds: number | null; createdAt: string; updatedAt: string }>();

    const schedules = await env.DB.prepare(
      "SELECT id, playlist_id AS playlistId, device_id AS deviceId, start_at AS startAt, end_at AS endAt, created_at AS createdAt, updated_at AS updatedAt FROM schedules WHERE playlist_id IN (SELECT id FROM playlists WHERE owner_id = ?) ORDER BY created_at DESC LIMIT 50"
    )
      .bind(session.userId)
      .all<{ id: string; playlistId: string; deviceId: string; startAt: string; endAt: string | null; createdAt: string; updatedAt: string }>();

    const playlistItems = await env.DB.prepare(
      "SELECT id, playlist_id AS playlistId, media_id AS mediaId, duration_seconds AS durationSeconds, position AS `order` FROM playlist_items WHERE playlist_id IN (SELECT id FROM playlists WHERE owner_id = ?) ORDER BY position ASC"
    )
      .bind(session.userId)
      .all<{ id: string; playlistId: string; mediaId: string; durationSeconds: number; order: number }>();

    const devices = await env.DB.prepare(
      "SELECT id, name, is_active AS isActive, last_seen_at AS lastSeenAt, created_at AS createdAt, updated_at AS updatedAt FROM devices ORDER BY updated_at DESC LIMIT 100"
    )
      .all<{ id: string; name: string; isActive: number; lastSeenAt: string | null; createdAt: string; updatedAt: string }>();

    const deviceEvents = await env.DB.prepare(
      "SELECT id, device_id AS deviceId, event_type AS type, payload, created_at AS createdAt FROM device_events ORDER BY created_at DESC LIMIT 100"
    )
      .all<{ id: string; deviceId: string; type: string; payload: string | null; createdAt: string }>();

    const itemsByPlaylist = new Map<string, any[]>();
    for (const item of playlistItems.results ?? []) {
      if (!itemsByPlaylist.has(item.playlistId)) {
        itemsByPlaylist.set(item.playlistId, []);
      }
      itemsByPlaylist.get(item.playlistId)!.push(item);
    }

    const enrichedPlaylists = (playlists.results ?? []).map((playlist) => ({
      ...playlist,
      isActive: playlist.isActive === 1,
      items: itemsByPlaylist.get(playlist.id) ?? []
    }));

    return json({
      playlists: enrichedPlaylists,
      media: media.results ?? [],
      schedules: schedules.results ?? [],
      devices: (devices.results ?? []).map((device) => ({
        id: device.id,
        name: device.name,
        isActive: device.isActive === 1,
        lastSeenAt: device.lastSeenAt,
        createdAt: device.createdAt,
        updatedAt: device.updatedAt
      })),
      deviceEvents: (deviceEvents.results ?? []).map((event) => {
        let playlistId: string | undefined;
        if (event.payload) {
          try {
            const parsed = JSON.parse(event.payload) as { playlistId?: string } | null;
            if (parsed && typeof parsed.playlistId === "string") {
              playlistId = parsed.playlistId;
            }
          } catch (parseError) {
            console.warn("Failed to parse device event payload", parseError);
          }
        }
        return {
          id: event.id,
          type: event.type,
          deviceId: event.deviceId,
          playlistId,
          timestamp: event.createdAt
        };
      })
    });
  });
}
