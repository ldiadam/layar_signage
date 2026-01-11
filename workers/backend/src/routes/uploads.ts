import { authenticateRequest } from "./auth";
import { error, json } from "../utils/response";
import type { Env } from "../types";

interface SignBody {
  filename?: string;
  size?: number;
  type?: string;
}

export function registerUploadRoutes(router: any) {
  router.post("/uploads/sign", async (request: Request, env: Env) => {
    const session = await authenticateRequest(request, env);
    if (!session) {
      return error("Unauthorized", 401);
    }

    const payload = (await request.json().catch(() => null)) as SignBody | null;
    if (!payload?.filename || typeof payload.size !== "number" || !payload.type) {
      return error("Invalid payload", 400);
    }

    const maxSize = parseInt(env.MAX_FILE_SIZE_BYTES, 10) || 50 * 1024 * 1024;
    if (payload.size > maxSize) {
      return error("File too large", 413);
    }

    if (!/\.(mp4|png|jpe?g)$/i.test(payload.filename)) {
      return error("Unsupported file type", 415);
    }

    const assetId = crypto.randomUUID();
    const now = new Date().toISOString();
    const sanitizedName = payload.filename.replace(/[^a-zA-Z0-9._-]/g, "-");
    const r2Key = `${session.userId}/${assetId}/${sanitizedName}`;
    //const r2key = `${session.userId}/${assetId}/${sanitizedName}`; // IGNORE

    await env.DB.prepare(
      "INSERT INTO media_assets (id, owner_id, kind, filename, r2_key, content_type, size_bytes, duration_seconds, checksum, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
    )
      .bind(
        assetId,
        session.userId,
        payload.type.startsWith("video") ? "video" : "image",
        sanitizedName,
        r2Key,
        payload.type,
        payload.size,
        null,
        "pending",
        now,
        now
      )
      .run();

    const uploadUrl = `${env.PUBLIC_BASE_URL}/uploads/${assetId}`;

    return json({ uploadUrl, assetId }, { status: 201 });
  });

  router.put("/uploads/:assetId", async (request: Request, env: Env) => {
    const session = await authenticateRequest(request, env);
    if (!session) {
      return error("Unauthorized", 401);
    }

    const { assetId } = (request as any).params as { assetId: string };

    const asset = await env.DB.prepare(
      "SELECT id, owner_id AS ownerId, r2_key AS r2Key, content_type AS contentType FROM media_assets WHERE id = ?"
    )
      .bind(assetId)
      .first<{ id: string; ownerId: string; r2Key: string; contentType: string }>();

    if (!asset || asset.ownerId !== session.userId) {
      return error("Not found", 404);
    }

    const body = await request.arrayBuffer();
    await env.MEDIA_BUCKET.put(asset.r2Key, body, {
      httpMetadata: {
        contentType: asset.contentType
      }
    });

    await env.DB.prepare("UPDATE media_assets SET checksum = ?, updated_at = ? WHERE id = ?")
      .bind("stored", new Date().toISOString(), assetId)
      .run();

    return new Response(null, {
      status: 204,
      headers: {
        "Access-Control-Allow-Origin": "*"
      }
    });
  });

  router.post("/uploads/:assetId/complete", async (request: Request, env: Env) => {
    const session = await authenticateRequest(request, env);
    if (!session) {
      return error("Unauthorized", 401);
    }

    const { assetId } = (request as any).params as { assetId: string };

    const asset = await env.DB.prepare("SELECT id, owner_id AS ownerId FROM media_assets WHERE id = ?")
      .bind(assetId)
      .first<{ id: string; ownerId: string }>();

    if (!asset || asset.ownerId !== session.userId) {
      return error("Not found", 404);
    }

    await env.DB.prepare("UPDATE media_assets SET checksum = ?, updated_at = ? WHERE id = ?")
      .bind("complete", new Date().toISOString(), assetId)
      .run();

    return json({ status: "ok" });
  });

  router.get("/uploads/:assetId/*", async (request: Request, env: Env) => {
    const { assetId } = (request as any).params as { assetId: string };
    if (!assetId) {
      return error("Asset id required", 400);
    }

    const asset = await env.DB.prepare(
      "SELECT owner_id AS ownerId, r2_key AS r2Key, content_type AS contentType FROM media_assets WHERE id = ?"
    )
      .bind(assetId)
      .first<{ ownerId: string; r2Key: string; contentType: string }>();

    if (!asset) {
      return error("Asset not found", 404);
    }

    const requestPath = new URL(request.url).pathname.replace(`/uploads/${assetId}`, "").replace(/^\//, "");
    const expectedPrefix = asset.r2Key.replace(/[^/]+$/, "");
    const resolvedKey = requestPath ? `${expectedPrefix}${requestPath}` : asset.r2Key;

    const object = await env.MEDIA_BUCKET.get(resolvedKey);

    if (!object || !object.body) {
      return error("Asset unavailable", 404);
    }

    return new Response(object.body, {
      headers: {
        "Content-Type": asset.contentType,
        "Cache-Control": "public, max-age=3600",
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Headers": "*",
        "Access-Control-Allow-Methods": "GET,POST,PUT,PATCH,DELETE,OPTIONS"
      }
    });
  });

}
