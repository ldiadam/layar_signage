import { authenticateRequest } from "./auth";
import { error, json } from "../utils/response";
import type { Env } from "../types";

interface SchedulePayload {
  playlistId?: string;
  deviceId?: string;
  startAt?: string;
  endAt?: string | null;
}

export function registerScheduleRoutes(router: any) {
  router.get("/schedules", async (request: Request, env: Env) => {
    const session = await authenticateRequest(request, env);
    if (!session) {
      return error("Unauthorized", 401);
    }

    const schedules = await env.DB.prepare(
      `SELECT s.id, s.playlist_id AS playlistId, s.device_id AS deviceId, s.start_at AS startAt, s.end_at AS endAt, s.created_at AS createdAt, s.updated_at AS updatedAt
       FROM schedules s
       JOIN playlists p ON p.id = s.playlist_id
       WHERE p.owner_id = ?
       ORDER BY s.start_at DESC`
    )
      .bind(session.userId)
      .all<{ id: string; playlistId: string; deviceId: string; startAt: string; endAt: string | null; createdAt: string; updatedAt: string }>();

    return json({ schedules: schedules.results ?? [] });
  });

  router.post("/schedules", async (request: Request, env: Env) => {
    const session = await authenticateRequest(request, env);
    if (!session || session.role !== "admin") {
      return error("Unauthorized", 401);
    }

    const body = (await request.json().catch(() => null)) as SchedulePayload | null;
    if (!body?.playlistId || !body.deviceId || !body.startAt) {
      return error("playlistId, deviceId, and startAt are required", 400);
    }

    const playlist = await env.DB.prepare(
      "SELECT id FROM playlists WHERE id = ? AND owner_id = ?"
    )
      .bind(body.playlistId, session.userId)
      .first<{ id: string }>();

    if (!playlist) {
      return error("Playlist not found", 404);
    }

    const device = await env.DB.prepare(
      "SELECT id FROM devices WHERE id = ? AND is_active = 1"
    )
      .bind(body.deviceId)
      .first<{ id: string }>();

    if (!device) {
      return error("Device not found", 404);
    }

    const scheduleId = crypto.randomUUID();
    const nowIso = new Date().toISOString();

    await env.DB.prepare(
      "INSERT INTO schedules (id, playlist_id, device_id, start_at, end_at, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)"
    )
      .bind(scheduleId, body.playlistId, body.deviceId, body.startAt, body.endAt ?? null, nowIso, nowIso)
      .run();

    return json({
      id: scheduleId,
      playlistId: body.playlistId,
      deviceId: body.deviceId,
      startAt: body.startAt,
      endAt: body.endAt ?? null,
      createdAt: nowIso,
      updatedAt: nowIso
    }, { status: 201 });
  });

  router.delete("/schedules/:id", async (request: Request, env: Env) => {
    const session = await authenticateRequest(request, env);
    if (!session || session.role !== "admin") {
      return error("Unauthorized", 401);
    }

    const { id } = (request as any).params as { id: string };
    if (!id) {
      return error("Schedule id required", 400);
    }

    const schedule = await env.DB.prepare(
      "SELECT s.id FROM schedules s JOIN playlists p ON p.id = s.playlist_id WHERE s.id = ? AND p.owner_id = ?"
    )
      .bind(id, session.userId)
      .first<{ id: string }>();

    if (!schedule) {
      return error("Schedule not found", 404);
    }

    await env.DB.prepare(
      "DELETE FROM schedules WHERE id = ?"
    )
      .bind(id)
      .run();

    return json({ status: "deleted" });
  });
}
