var __defProp = Object.defineProperty;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __esm = (fn, res) => function __init() {
  return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
};
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};

// .wrangler/tmp/bundle-WcUKSt/checked-fetch.js
function checkURL(request, init) {
  const url = request instanceof URL ? request : new URL(
    (typeof request === "string" ? new Request(request, init) : request).url
  );
  if (url.port && url.port !== "443" && url.protocol === "https:") {
    if (!urls.has(url.toString())) {
      urls.add(url.toString());
      console.warn(
        `WARNING: known issue with \`fetch()\` requests to custom HTTPS ports in published Workers:
 - ${url.toString()} - the custom port will be ignored when the Worker is published using the \`wrangler deploy\` command.
`
      );
    }
  }
}
var urls;
var init_checked_fetch = __esm({
  ".wrangler/tmp/bundle-WcUKSt/checked-fetch.js"() {
    "use strict";
    urls = /* @__PURE__ */ new Set();
    globalThis.fetch = new Proxy(globalThis.fetch, {
      apply(target, thisArg, argArray) {
        const [request, init] = argArray;
        checkURL(request, init);
        return Reflect.apply(target, thisArg, argArray);
      }
    });
  }
});

// wrangler-modules-watch:wrangler:modules-watch
var init_wrangler_modules_watch = __esm({
  "wrangler-modules-watch:wrangler:modules-watch"() {
    init_checked_fetch();
    init_modules_watch_stub();
  }
});

// ../../node_modules/wrangler/templates/modules-watch-stub.js
var init_modules_watch_stub = __esm({
  "../../node_modules/wrangler/templates/modules-watch-stub.js"() {
    init_wrangler_modules_watch();
  }
});

// src/utils/jwt.ts
var jwt_exports = {};
__export(jwt_exports, {
  signJwt: () => signJwt,
  verifyJwt: () => verifyJwt
});
async function importKey(secret) {
  return crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    {
      name: "HMAC",
      hash: "SHA-256"
    },
    false,
    ["sign", "verify"]
  );
}
function base64url(buffer) {
  return btoa(String.fromCharCode(...new Uint8Array(buffer))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}
function uint8ArrayFromString(value) {
  return new TextEncoder().encode(value);
}
async function signJwt(payload, secret, ttlSeconds) {
  const header = { alg: "HS256", typ: "JWT" };
  const exp = Math.floor(Date.now() / 1e3) + ttlSeconds;
  const body = { ...payload, exp };
  const headerEncoded = base64url(uint8ArrayFromString(JSON.stringify(header)));
  const payloadEncoded = base64url(uint8ArrayFromString(JSON.stringify(body)));
  const toSign = `${headerEncoded}.${payloadEncoded}`;
  const key = await importKey(secret);
  const signature = await crypto.subtle.sign("HMAC", key, uint8ArrayFromString(toSign));
  const signatureEncoded = base64url(signature);
  return `${toSign}.${signatureEncoded}`;
}
async function verifyJwt(token, secret) {
  const [headerSegment, payloadSegment, signatureSegment] = token.split(".");
  if (!headerSegment || !payloadSegment || !signatureSegment) {
    return null;
  }
  const toVerify = `${headerSegment}.${payloadSegment}`;
  const key = await importKey(secret);
  const signatureBytes = Uint8Array.from(atob(signatureSegment.replace(/-/g, "+").replace(/_/g, "/")), (char) => char.charCodeAt(0));
  const isValid = await crypto.subtle.verify("HMAC", key, signatureBytes, uint8ArrayFromString(toVerify));
  if (!isValid) {
    return null;
  }
  const payloadJson = decodeURIComponent(
    atob(payloadSegment.replace(/-/g, "+").replace(/_/g, "/")).split("").map((char) => `%${`00${char.charCodeAt(0).toString(16)}`.slice(-2)}`).join("")
  );
  const payload = JSON.parse(payloadJson);
  if (payload.exp < Math.floor(Date.now() / 1e3)) {
    return null;
  }
  return payload;
}
var init_jwt = __esm({
  "src/utils/jwt.ts"() {
    "use strict";
    init_checked_fetch();
    init_modules_watch_stub();
  }
});

// .wrangler/tmp/bundle-WcUKSt/middleware-loader.entry.ts
init_checked_fetch();
init_modules_watch_stub();

// .wrangler/tmp/bundle-WcUKSt/middleware-insertion-facade.js
init_checked_fetch();
init_modules_watch_stub();

// src/index.ts
init_checked_fetch();
init_modules_watch_stub();

// ../../node_modules/itty-router/index.mjs
init_checked_fetch();
init_modules_watch_stub();
var e = ({ base: e2 = "", routes: t = [] } = {}) => ({ __proto__: new Proxy({}, { get: (o2, s2, r, n) => (o3, ...a) => t.push([s2.toUpperCase(), RegExp(`^${(n = (e2 + "/" + o3).replace(/\/+(\/|$)/g, "$1")).replace(/(\/?\.?):(\w+)\+/g, "($1(?<$2>*))").replace(/(\/?\.?):(\w+)/g, "($1(?<$2>[^$1/]+?))").replace(/\./g, "\\.").replace(/(\/?)\*/g, "($1.*)?")}/*$`), a, n]) && r }), routes: t, async handle(e3, ...o2) {
  let s2, r, n = new URL(e3.url), a = e3.query = { __proto__: null };
  for (let [e4, t2] of n.searchParams)
    a[e4] = void 0 === a[e4] ? t2 : [a[e4], t2].flat();
  for (let [a2, c, l2, i2] of t)
    if ((a2 === e3.method || "ALL" === a2) && (r = n.pathname.match(c))) {
      e3.params = r.groups || {}, e3.route = i2;
      for (let t2 of l2)
        if (void 0 !== (s2 = await t2(e3.proxy || e3, ...o2)))
          return s2;
    }
} });
var o = (e2 = "text/plain; charset=utf-8", t) => (o2, s2 = {}) => {
  const { headers: r = {}, ...n } = s2;
  return "Response" === o2?.constructor.name ? o2 : new Response(t ? t(o2) : o2, { headers: { "content-type": e2, ...r }, ...n });
};
var s = o("application/json; charset=utf-8", JSON.stringify);
var l = o("text/html");
var i = o("image/jpeg");
var p = o("image/png");
var d = o("image/webp");

// src/routes/auth.ts
init_checked_fetch();
init_modules_watch_stub();

// src/utils/response.ts
init_checked_fetch();
init_modules_watch_stub();
function json(body, init) {
  return new Response(JSON.stringify(body), {
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Headers": "*",
      "Access-Control-Allow-Methods": "GET,POST,PUT,PATCH,DELETE,OPTIONS"
    },
    ...init
  });
}
function error(message, status = 400) {
  return json({ message }, { status });
}

// src/utils/password.ts
init_checked_fetch();
init_modules_watch_stub();
var encoder = new TextEncoder();
function toHex(buffer) {
  return Array.from(new Uint8Array(buffer)).map((byte) => byte.toString(16).padStart(2, "0")).join("");
}
async function hashPassword(password, salt) {
  const data = encoder.encode(`${salt}:${password}`);
  const hash = await crypto.subtle.digest("SHA-256", data);
  return `${salt}:${toHex(hash)}`;
}
async function verifyPassword(password, stored) {
  const parts = stored.split(":");
  if (parts.length !== 2) {
    return false;
  }
  const [salt] = parts;
  const computed = await hashPassword(password, salt);
  return computed === stored;
}
function generateSalt() {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

// src/routes/auth.ts
init_jwt();
function registerAuthRoutes(router2) {
  router2.post("/auth/login", async (request, env) => {
    const body = await request.json().catch(() => null);
    if (!body?.email || !body?.password) {
      return error("Missing email or password", 400);
    }
    const stmt = env.DB.prepare("SELECT id, email, password_hash AS passwordHash, role FROM users WHERE email = ?").bind(
      body.email.toLowerCase()
    );
    const user = await stmt.first();
    if (!user) {
      await new Promise((resolve) => setTimeout(resolve, 300));
      return error("Invalid credentials", 401);
    }
    const isValid = await verifyPassword(body.password, user.passwordHash);
    if (!isValid) {
      await new Promise((resolve) => setTimeout(resolve, 300));
      return error("Invalid credentials", 401);
    }
    const ttl = parseInt(env.TOKEN_TTL_SECONDS, 10) || 86400;
    const token = await signJwt(
      {
        userId: user.id,
        email: user.email,
        role: user.role
      },
      "test",
      ttl
    );
    return json({ token, user: { id: user.id, email: user.email, role: user.role } });
  });
  router2.post("/auth/bootstrap", async (request, env) => {
    const authHeader = request.headers.get("authorization");
    const token = authHeader?.replace(/^Bearer\s+/i, "");
    if (token !== env.ADMIN_SEED_TOKEN) {
      return error("Forbidden", 403);
    }
    const body = await request.json().catch(() => null);
    if (!body?.email || !body?.password) {
      return error("Missing email or password", 400);
    }
    const existing = await env.DB.prepare("SELECT id FROM users WHERE email = ?").bind(body.email.toLowerCase()).first();
    if (existing) {
      return error("User already exists", 409);
    }
    const userId = crypto.randomUUID();
    const salt = generateSalt();
    const passwordHash = await hashPassword(body.password, salt);
    const now = (/* @__PURE__ */ new Date()).toISOString();
    await env.DB.prepare(
      "INSERT INTO users (id, email, password_hash, role, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)"
    ).bind(userId, body.email.toLowerCase(), passwordHash, "admin", now, now).run();
    return json({ id: userId, email: body.email.toLowerCase(), role: "admin" }, { status: 201 });
  });
  router2.get("/auth/me", async (request, env) => {
    const session = await authenticateRequest(request, env);
    if (!session) {
      return error("Unauthorized", 401);
    }
    return json({ user: { id: session.userId, email: session.email, role: session.role } });
  });
}
async function authenticateRequest(request, env) {
  const authorization = request.headers.get("authorization");
  if (!authorization) {
    return null;
  }
  const token = authorization.replace(/^Bearer\s+/i, "");
  const { verifyJwt: verifyJwt2 } = await Promise.resolve().then(() => (init_jwt(), jwt_exports));
  return verifyJwt2(token, "test");
}

// src/routes/dashboard.ts
init_checked_fetch();
init_modules_watch_stub();
function registerDashboardRoutes(router2) {
  router2.get("/dashboard/summary", async (request, env) => {
    const session = await authenticateRequest(request, env);
    if (!session) {
      return error("Unauthorized", 401);
    }
    const playlists = await env.DB.prepare(
      "SELECT id, owner_id AS ownerId, name, is_active AS isActive, created_at AS createdAt, updated_at AS updatedAt FROM playlists WHERE owner_id = ? ORDER BY updated_at DESC"
    ).bind(session.userId).all();
    const media = await env.DB.prepare(
      "SELECT id, owner_id AS ownerId, kind, filename, r2_key AS r2Key, content_type AS contentType, size_bytes AS sizeBytes, duration_seconds AS durationSeconds, created_at AS createdAt, updated_at AS updatedAt FROM media_assets WHERE owner_id = ? ORDER BY created_at DESC LIMIT 50"
    ).bind(session.userId).all();
    const schedules = await env.DB.prepare(
      "SELECT id, playlist_id AS playlistId, device_id AS deviceId, start_at AS startAt, end_at AS endAt, created_at AS createdAt, updated_at AS updatedAt FROM schedules WHERE playlist_id IN (SELECT id FROM playlists WHERE owner_id = ?) ORDER BY created_at DESC LIMIT 50"
    ).bind(session.userId).all();
    const playlistItems = await env.DB.prepare(
      "SELECT id, playlist_id AS playlistId, media_id AS mediaId, duration_seconds AS durationSeconds, position AS `order` FROM playlist_items WHERE playlist_id IN (SELECT id FROM playlists WHERE owner_id = ?) ORDER BY position ASC"
    ).bind(session.userId).all();
    const devices = await env.DB.prepare(
      "SELECT id, name, is_active AS isActive, last_seen_at AS lastSeenAt, created_at AS createdAt, updated_at AS updatedAt FROM devices ORDER BY updated_at DESC LIMIT 100"
    ).all();
    const deviceEvents = await env.DB.prepare(
      "SELECT id, device_id AS deviceId, event_type AS type, payload, created_at AS createdAt FROM device_events ORDER BY created_at DESC LIMIT 100"
    ).all();
    const itemsByPlaylist = /* @__PURE__ */ new Map();
    for (const item of playlistItems.results ?? []) {
      if (!itemsByPlaylist.has(item.playlistId)) {
        itemsByPlaylist.set(item.playlistId, []);
      }
      itemsByPlaylist.get(item.playlistId).push(item);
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
        let playlistId;
        if (event.payload) {
          try {
            const parsed = JSON.parse(event.payload);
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

// src/routes/playlists.ts
init_checked_fetch();
init_modules_watch_stub();
function registerPlaylistRoutes(router2) {
  router2.post("/playlists", async (request, env) => {
    const session = await authenticateRequest(request, env);
    if (!session) {
      return error("Unauthorized", 401);
    }
    const body = await request.json().catch(() => null);
    if (!body?.name) {
      return error("Playlist name required", 400);
    }
    const playlistId = crypto.randomUUID();
    const now = (/* @__PURE__ */ new Date()).toISOString();
    await env.DB.prepare(
      "INSERT INTO playlists (id, owner_id, name, is_active, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)"
    ).bind(playlistId, session.userId, body.name, 1, now, now).run();
    if (Array.isArray(body.items) && body.items.length > 0) {
      const insert = env.DB.prepare(
        "INSERT INTO playlist_items (id, playlist_id, media_id, duration_seconds, position, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)"
      );
      for (const [index, item] of body.items.entries()) {
        await insert.bind(crypto.randomUUID(), playlistId, item.mediaId, item.durationSeconds, index, now, now).run();
      }
    }
    await notifyPlaylistChange(env, session.userId, playlistId, now);
    return json({ id: playlistId, name: body.name, isActive: true }, { status: 201 });
  });
  router2.get("/playlists", async (request, env) => {
    const session = await authenticateRequest(request, env);
    if (!session) {
      return error("Unauthorized", 401);
    }
    const playlists = await env.DB.prepare(
      "SELECT id, owner_id AS ownerId, name, is_active AS isActive, created_at AS createdAt, updated_at AS updatedAt FROM playlists WHERE owner_id = ? ORDER BY updated_at DESC"
    ).bind(session.userId).all();
    return json(
      playlists.results?.map((playlist) => ({
        ...playlist,
        isActive: playlist.isActive === 1
      })) ?? []
    );
  });
  router2.get("/playlists/:id", async (request, env) => {
    const session = await authenticateRequest(request, env);
    if (!session) {
      return error("Unauthorized", 401);
    }
    const { id } = request.params;
    const playlist = await env.DB.prepare(
      "SELECT id, owner_id AS ownerId, name, is_active AS isActive, created_at AS createdAt, updated_at AS updatedAt FROM playlists WHERE owner_id = ? AND id = ?"
    ).bind(session.userId, id).first();
    if (!playlist) {
      return error("Not found", 404);
    }
    const items = await env.DB.prepare(
      "SELECT id, playlist_id AS playlistId, media_id AS mediaId, duration_seconds AS durationSeconds, position AS `order`, created_at AS createdAt, updated_at AS updatedAt FROM playlist_items WHERE playlist_id = ? ORDER BY position ASC"
    ).bind(id).all();
    return json({ ...playlist, isActive: playlist.isActive === 1, items: items.results ?? [] });
  });
  router2.patch("/playlists/:id", async (request, env) => {
    const session = await authenticateRequest(request, env);
    if (!session) {
      return error("Unauthorized", 401);
    }
    const { id } = request.params;
    const payload = await request.json().catch(() => null);
    if (!payload || !payload.name && typeof payload.isActive !== "boolean") {
      return error("Nothing to update", 400);
    }
    const updates = [];
    const bindings = [];
    if (payload.name) {
      updates.push("name = ?");
      bindings.push(payload.name.trim());
    }
    if (typeof payload.isActive === "boolean") {
      updates.push("is_active = ?");
      bindings.push(payload.isActive ? 1 : 0);
    }
    const now = (/* @__PURE__ */ new Date()).toISOString();
    updates.push("updated_at = ?");
    bindings.push(now);
    const result = await env.DB.prepare(
      `UPDATE playlists SET ${updates.join(", ")} WHERE owner_id = ? AND id = ?`
    ).bind(...bindings, session.userId, id).run();
    if (!result.success || result.meta.changes === 0) {
      return error("Playlist not found", 404);
    }
    await notifyPlaylistChange(env, session.userId, id, now);
    return json({ ok: true, updatedAt: now });
  });
  router2.delete("/playlists/:id", async (request, env) => {
    const session = await authenticateRequest(request, env);
    if (!session) {
      return error("Unauthorized", 401);
    }
    const { id } = request.params;
    const result = await env.DB.prepare(
      "DELETE FROM playlists WHERE owner_id = ? AND id = ?"
    ).bind(session.userId, id).run();
    if (!result.success || result.meta.changes === 0) {
      return error("Playlist not found", 404);
    }
    const now = (/* @__PURE__ */ new Date()).toISOString();
    await notifyPlaylistChange(env, session.userId, id, now);
    return json({ status: "deleted" });
  });
  router2.post("/playlists/:id/items", async (request, env) => {
    const session = await authenticateRequest(request, env);
    if (!session) {
      return error("Unauthorized", 401);
    }
    const { id } = request.params;
    const payload = await request.json().catch(() => null);
    if (!payload?.mediaId) {
      return error("mediaId is required", 400);
    }
    const playlist = await env.DB.prepare(
      "SELECT id FROM playlists WHERE owner_id = ? AND id = ?"
    ).bind(session.userId, id).first();
    if (!playlist) {
      return error("Playlist not found", 404);
    }
    const itemCountRow = await env.DB.prepare(
      "SELECT COUNT(*) AS count FROM playlist_items WHERE playlist_id = ?"
    ).bind(id).first();
    const currentCount = itemCountRow?.count ?? 0;
    const desiredPosition = payload.position ?? currentCount;
    const position = Math.max(0, Math.min(desiredPosition, currentCount));
    const now = (/* @__PURE__ */ new Date()).toISOString();
    const itemId = crypto.randomUUID();
    await env.DB.prepare(
      "UPDATE playlist_items SET position = position + 1 WHERE playlist_id = ? AND position >= ?"
    ).bind(id, position).run();
    await env.DB.prepare(
      "INSERT INTO playlist_items (id, playlist_id, media_id, duration_seconds, position, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)"
    ).bind(
      itemId,
      id,
      payload.mediaId,
      Math.max(5, payload.durationSeconds ?? 10),
      position,
      now,
      now
    ).run();
    await env.DB.prepare("UPDATE playlists SET updated_at = ? WHERE id = ?").bind(now, id).run();
    await notifyPlaylistChange(env, session.userId, id, now);
    return json({ id: itemId, position, createdAt: now });
  });
  router2.delete("/playlists/:id/items/:itemId", async (request, env) => {
    const session = await authenticateRequest(request, env);
    if (!session) {
      return error("Unauthorized", 401);
    }
    const { id, itemId } = request.params;
    const item = await env.DB.prepare(
      "SELECT playlist_id AS playlistId, position FROM playlist_items WHERE id = ?"
    ).bind(itemId).first();
    if (!item || item.playlistId !== id) {
      return error("Item not found", 404);
    }
    const playlist = await env.DB.prepare(
      "SELECT id FROM playlists WHERE owner_id = ? AND id = ?"
    ).bind(session.userId, id).first();
    if (!playlist) {
      return error("Playlist not found", 404);
    }
    await env.DB.prepare("DELETE FROM playlist_items WHERE id = ?").bind(itemId).run();
    await env.DB.prepare(
      "UPDATE playlist_items SET position = position - 1 WHERE playlist_id = ? AND position > ?"
    ).bind(id, item.position).run();
    const now = (/* @__PURE__ */ new Date()).toISOString();
    await env.DB.prepare("UPDATE playlists SET updated_at = ? WHERE id = ?").bind(now, id).run();
    await notifyPlaylistChange(env, session.userId, id, now);
    return json({ status: "deleted" });
  });
}
async function notifyPlaylistChange(env, ownerId, playlistId, timestamp) {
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

// src/routes/uploads.ts
init_checked_fetch();
init_modules_watch_stub();
function registerUploadRoutes(router2) {
  router2.post("/uploads/sign", async (request, env) => {
    const session = await authenticateRequest(request, env);
    if (!session) {
      return error("Unauthorized", 401);
    }
    const payload = await request.json().catch(() => null);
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
    const now = (/* @__PURE__ */ new Date()).toISOString();
    const sanitizedName = payload.filename.replace(/[^a-zA-Z0-9._-]/g, "-");
    const r2Key = `${session.userId}/${assetId}/${sanitizedName}`;
    await env.DB.prepare(
      "INSERT INTO media_assets (id, owner_id, kind, filename, r2_key, content_type, size_bytes, duration_seconds, checksum, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
    ).bind(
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
    ).run();
    const uploadUrl = `${env.PUBLIC_BASE_URL}/uploads/${assetId}`;
    return json({ uploadUrl, assetId }, { status: 201 });
  });
  router2.put("/uploads/:assetId", async (request, env) => {
    const session = await authenticateRequest(request, env);
    if (!session) {
      return error("Unauthorized", 401);
    }
    const { assetId } = request.params;
    const asset = await env.DB.prepare(
      "SELECT id, owner_id AS ownerId, r2_key AS r2Key, content_type AS contentType FROM media_assets WHERE id = ?"
    ).bind(assetId).first();
    if (!asset || asset.ownerId !== session.userId) {
      return error("Not found", 404);
    }
    const body = await request.arrayBuffer();
    await env.MEDIA_BUCKET.put(asset.r2Key, body, {
      httpMetadata: {
        contentType: asset.contentType
      }
    });
    await env.DB.prepare("UPDATE media_assets SET checksum = ?, updated_at = ? WHERE id = ?").bind("stored", (/* @__PURE__ */ new Date()).toISOString(), assetId).run();
    return new Response(null, {
      status: 204,
      headers: {
        "Access-Control-Allow-Origin": "*"
      }
    });
  });
  router2.post("/uploads/:assetId/complete", async (request, env) => {
    const session = await authenticateRequest(request, env);
    if (!session) {
      return error("Unauthorized", 401);
    }
    const { assetId } = request.params;
    const asset = await env.DB.prepare("SELECT id, owner_id AS ownerId FROM media_assets WHERE id = ?").bind(assetId).first();
    if (!asset || asset.ownerId !== session.userId) {
      return error("Not found", 404);
    }
    await env.DB.prepare("UPDATE media_assets SET checksum = ?, updated_at = ? WHERE id = ?").bind("complete", (/* @__PURE__ */ new Date()).toISOString(), assetId).run();
    return json({ status: "ok" });
  });
  router2.get("/uploads/:assetId/*", async (request, env) => {
    const { assetId } = request.params;
    if (!assetId) {
      return error("Asset id required", 400);
    }
    const asset = await env.DB.prepare(
      "SELECT owner_id AS ownerId, r2_key AS r2Key, content_type AS contentType FROM media_assets WHERE id = ?"
    ).bind(assetId).first();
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

// src/routes/devices.ts
init_checked_fetch();
init_modules_watch_stub();
function registerDeviceRoutes(router2) {
  router2.get("/devices", async (request, env) => {
    const session = await authenticateRequest(request, env);
    if (!session || session.role !== "admin") {
      return error("Unauthorized", 401);
    }
    const devices = await env.DB.prepare(
      "SELECT id, name, auth_token_hash AS authTokenHash, is_active AS isActive, last_seen_at AS lastSeenAt, created_at AS createdAt, updated_at AS updatedAt FROM devices ORDER BY created_at DESC"
    ).all();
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
  router2.post("/devices/register", async (request, env) => {
    const session = await authenticateRequest(request, env);
    if (!session || session.role !== "admin") {
      return error("Unauthorized", 401);
    }
    const body = await request.json().catch(() => null);
    if (!body?.name) {
      return error("Device name required", 400);
    }
    const deviceId = body.deviceId ?? crypto.randomUUID();
    const authToken = body.authToken ?? crypto.randomUUID();
    const salt = crypto.randomUUID().replace(/-/g, "");
    const secret = `${salt}:${authToken}`;
    const secretDigest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(secret));
    const hashed = Array.from(new Uint8Array(secretDigest), (byte) => byte.toString(16).padStart(2, "0")).join("");
    const now = (/* @__PURE__ */ new Date()).toISOString();
    await env.DB.prepare(
      "INSERT INTO devices (id, name, auth_token_hash, is_active, last_seen_at, created_at, updated_at) VALUES (?, ?, ?, 1, NULL, ?, ?)"
    ).bind(deviceId, body.name, `${salt}:${hashed}`, now, now).run();
    return json({ deviceId, authToken }, { status: 201 });
  });
  router2.patch("/devices/:id", async (request, env) => {
    const session = await authenticateRequest(request, env);
    if (!session || session.role !== "admin") {
      return error("Unauthorized", 401);
    }
    const { id } = request.params;
    const payload = await request.json().catch(() => null);
    if (!payload || !payload.name && typeof payload.isActive !== "boolean") {
      return error("Nothing to update", 400);
    }
    const updates = [];
    const bindings = [];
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
    const now = (/* @__PURE__ */ new Date()).toISOString();
    updates.push("updated_at = ?");
    bindings.push(now);
    const result = await env.DB.prepare(
      `UPDATE devices SET ${updates.join(", ")} WHERE id = ?`
    ).bind(...bindings, id).run();
    if (!result.success || result.meta.changes === 0) {
      return error("Device not found", 404);
    }
    return json({ ok: true, updatedAt: now });
  });
  router2.delete("/devices/:id", async (request, env) => {
    const session = await authenticateRequest(request, env);
    if (!session || session.role !== "admin") {
      return error("Unauthorized", 401);
    }
    const { id } = request.params;
    const result = await env.DB.prepare("DELETE FROM devices WHERE id = ?").bind(id).run();
    if (!result.success || result.meta.changes === 0) {
      return error("Device not found", 404);
    }
    return json({ status: "deleted" });
  });
  router2.post("/devices/heartbeat", async (request, env) => {
    const body = await request.json().catch(() => null);
    if (!body?.deviceId || !body?.authToken) {
      return error("Missing device credentials", 400);
    }
    const device = await env.DB.prepare(
      "SELECT id, auth_token_hash AS authTokenHash FROM devices WHERE id = ? AND is_active = 1"
    ).bind(body.deviceId).first();
    if (!device || !await verifyDeviceSecret(body.authToken, device.authTokenHash)) {
      return error("Invalid device", 401);
    }
    const now = (/* @__PURE__ */ new Date()).toISOString();
    await env.DB.prepare("UPDATE devices SET last_seen_at = ?, updated_at = ? WHERE id = ?").bind(now, now, device.id).run();
    await env.DB.prepare(
      "INSERT INTO device_events (id, device_id, event_type, payload, created_at) VALUES (?, ?, ?, ?, ?)"
    ).bind(crypto.randomUUID(), device.id, "HEARTBEAT", JSON.stringify({ playlistId: body.playlistId }), now).run();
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
  router2.get("/devices/:deviceId/playlist", async (request, env) => {
    const { deviceId } = request.params;
    const device = await env.DB.prepare(
      "SELECT id, auth_token_hash AS authTokenHash FROM devices WHERE id = ? AND is_active = 1"
    ).bind(deviceId).first();
    if (!device) {
      return error("Device not registered", 404);
    }
    const authToken = request.headers.get("x-device-token");
    if (!authToken || !await verifyDeviceSecret(authToken, device.authTokenHash)) {
      return error("Unauthorized", 401);
    }
    const nowIso = (/* @__PURE__ */ new Date()).toISOString();
    const schedule = await env.DB.prepare(
      "SELECT s.playlist_id AS playlistId FROM schedules s WHERE s.device_id = ? AND s.start_at <= ? AND (s.end_at IS NULL OR s.end_at >= ?) ORDER BY s.start_at DESC LIMIT 1"
    ).bind(deviceId, nowIso, nowIso).first();
    if (!schedule) {
      return json({ playlist: null });
    }
    const playlist = await env.DB.prepare(
      "SELECT id, owner_id AS ownerId, name, is_active AS isActive, created_at AS createdAt, updated_at AS updatedAt FROM playlists WHERE id = ?"
    ).bind(schedule.playlistId).first();
    if (!playlist) {
      return json({ playlist: null });
    }
    const items = await env.DB.prepare(
      "SELECT id, playlist_id AS playlistId, media_id AS mediaId, duration_seconds AS durationSeconds, position AS `order`, created_at AS createdAt, updated_at AS UpdatedAt FROM playlist_items WHERE playlist_id = ? ORDER BY position ASC"
    ).bind(schedule.playlistId).all();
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
    ).bind(...itemResults.map((item) => item.mediaId)).all();
    return json({
      playlist: {
        ...playlist,
        isActive: playlist.isActive === 1,
        items: itemResults
      },
      media: Object.fromEntries((media.results ?? []).map((asset) => [asset.id, asset]))
    });
  });
}
async function verifyDeviceSecret(token, stored) {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) {
    return false;
  }
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${salt}:${token}`));
  const computed = Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
  return computed === hash;
}

// src/routes/schedules.ts
init_checked_fetch();
init_modules_watch_stub();
function registerScheduleRoutes(router2) {
  router2.get("/schedules", async (request, env) => {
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
    ).bind(session.userId).all();
    return json({ schedules: schedules.results ?? [] });
  });
  router2.post("/schedules", async (request, env) => {
    const session = await authenticateRequest(request, env);
    if (!session || session.role !== "admin") {
      return error("Unauthorized", 401);
    }
    const body = await request.json().catch(() => null);
    if (!body?.playlistId || !body.deviceId || !body.startAt) {
      return error("playlistId, deviceId, and startAt are required", 400);
    }
    const playlist = await env.DB.prepare(
      "SELECT id FROM playlists WHERE id = ? AND owner_id = ?"
    ).bind(body.playlistId, session.userId).first();
    if (!playlist) {
      return error("Playlist not found", 404);
    }
    const device = await env.DB.prepare(
      "SELECT id FROM devices WHERE id = ? AND is_active = 1"
    ).bind(body.deviceId).first();
    if (!device) {
      return error("Device not found", 404);
    }
    const scheduleId = crypto.randomUUID();
    const nowIso = (/* @__PURE__ */ new Date()).toISOString();
    await env.DB.prepare(
      "INSERT INTO schedules (id, playlist_id, device_id, start_at, end_at, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)"
    ).bind(scheduleId, body.playlistId, body.deviceId, body.startAt, body.endAt ?? null, nowIso, nowIso).run();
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
  router2.delete("/schedules/:id", async (request, env) => {
    const session = await authenticateRequest(request, env);
    if (!session || session.role !== "admin") {
      return error("Unauthorized", 401);
    }
    const { id } = request.params;
    if (!id) {
      return error("Schedule id required", 400);
    }
    const schedule = await env.DB.prepare(
      "SELECT s.id FROM schedules s JOIN playlists p ON p.id = s.playlist_id WHERE s.id = ? AND p.owner_id = ?"
    ).bind(id, session.userId).first();
    if (!schedule) {
      return error("Schedule not found", 404);
    }
    await env.DB.prepare(
      "DELETE FROM schedules WHERE id = ?"
    ).bind(id).run();
    return json({ status: "deleted" });
  });
}

// src/index.ts
var router = e();
router.get("/health", () => json({ status: "ok", timestamp: (/* @__PURE__ */ new Date()).toISOString() }));
registerAuthRoutes(router);
registerDashboardRoutes(router);
registerPlaylistRoutes(router);
registerUploadRoutes(router);
registerDeviceRoutes(router);
registerScheduleRoutes(router);
router.options(
  "*",
  () => new Response(null, {
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Headers": "*",
      "Access-Control-Allow-Methods": "GET,POST,PUT,PATCH,DELETE,OPTIONS"
    }
  })
);
router.all("*", () => json({ message: "Not Found" }, { status: 404 }));
var src_default = {
  fetch(request, env, ctx) {
    return router.handle(request, env, ctx);
  }
};
var DeviceCoordinator = class {
  state;
  env;
  constructor(state, env) {
    this.state = state;
    this.env = env;
  }
  async fetch(request) {
    const url = new URL(request.url);
    if (request.method === "POST" && url.pathname === "/notify") {
      const body = await request.json().catch(() => null);
      if (!body?.deviceId || !body.event) {
        return json({ message: "Invalid payload" }, { status: 400 });
      }
      await this.state.storage.put(body.deviceId, body.event);
      return json({ ok: true });
    }
    if (request.method === "GET" && url.pathname.startsWith("/status/")) {
      const deviceId = url.pathname.split("/").pop();
      const event = await this.state.storage.get(deviceId ?? "");
      return json({ deviceId, event: event ?? null });
    }
    return json({ message: "Not Found" }, { status: 404 });
  }
};

// ../../node_modules/wrangler/templates/middleware/middleware-ensure-req-body-drained.ts
init_checked_fetch();
init_modules_watch_stub();
var drainBody = async (request, env, _ctx, middlewareCtx) => {
  try {
    return await middlewareCtx.next(request, env);
  } finally {
    try {
      if (request.body !== null && !request.bodyUsed) {
        const reader = request.body.getReader();
        while (!(await reader.read()).done) {
        }
      }
    } catch (e2) {
      console.error("Failed to drain the unused request body.", e2);
    }
  }
};
var middleware_ensure_req_body_drained_default = drainBody;

// ../../node_modules/wrangler/templates/middleware/middleware-miniflare3-json-error.ts
init_checked_fetch();
init_modules_watch_stub();
function reduceError(e2) {
  return {
    name: e2?.name,
    message: e2?.message ?? String(e2),
    stack: e2?.stack,
    cause: e2?.cause === void 0 ? void 0 : reduceError(e2.cause)
  };
}
var jsonError = async (request, env, _ctx, middlewareCtx) => {
  try {
    return await middlewareCtx.next(request, env);
  } catch (e2) {
    const error2 = reduceError(e2);
    return Response.json(error2, {
      status: 500,
      headers: { "MF-Experimental-Error-Stack": "true" }
    });
  }
};
var middleware_miniflare3_json_error_default = jsonError;

// .wrangler/tmp/bundle-WcUKSt/middleware-insertion-facade.js
src_default.middleware = [
  middleware_ensure_req_body_drained_default,
  middleware_miniflare3_json_error_default,
  ...src_default.middleware ?? []
].filter(Boolean);
var middleware_insertion_facade_default = src_default;

// ../../node_modules/wrangler/templates/middleware/common.ts
init_checked_fetch();
init_modules_watch_stub();
var __facade_middleware__ = [];
function __facade_register__(...args) {
  __facade_middleware__.push(...args.flat());
}
function __facade_invokeChain__(request, env, ctx, dispatch, middlewareChain) {
  const [head, ...tail] = middlewareChain;
  const middlewareCtx = {
    dispatch,
    next(newRequest, newEnv) {
      return __facade_invokeChain__(newRequest, newEnv, ctx, dispatch, tail);
    }
  };
  return head(request, env, ctx, middlewareCtx);
}
function __facade_invoke__(request, env, ctx, dispatch, finalMiddleware) {
  return __facade_invokeChain__(request, env, ctx, dispatch, [
    ...__facade_middleware__,
    finalMiddleware
  ]);
}

// .wrangler/tmp/bundle-WcUKSt/middleware-loader.entry.ts
var __Facade_ScheduledController__ = class {
  constructor(scheduledTime, cron, noRetry) {
    this.scheduledTime = scheduledTime;
    this.cron = cron;
    this.#noRetry = noRetry;
  }
  #noRetry;
  noRetry() {
    if (!(this instanceof __Facade_ScheduledController__)) {
      throw new TypeError("Illegal invocation");
    }
    this.#noRetry();
  }
};
function wrapExportedHandler(worker) {
  if (worker.middleware === void 0 || worker.middleware.length === 0) {
    return worker;
  }
  for (const middleware of worker.middleware) {
    __facade_register__(middleware);
  }
  const fetchDispatcher = function(request, env, ctx) {
    if (worker.fetch === void 0) {
      throw new Error("Handler does not export a fetch() function.");
    }
    return worker.fetch(request, env, ctx);
  };
  return {
    ...worker,
    fetch(request, env, ctx) {
      const dispatcher = function(type, init) {
        if (type === "scheduled" && worker.scheduled !== void 0) {
          const controller = new __Facade_ScheduledController__(
            Date.now(),
            init.cron ?? "",
            () => {
            }
          );
          return worker.scheduled(controller, env, ctx);
        }
      };
      return __facade_invoke__(request, env, ctx, dispatcher, fetchDispatcher);
    }
  };
}
function wrapWorkerEntrypoint(klass) {
  if (klass.middleware === void 0 || klass.middleware.length === 0) {
    return klass;
  }
  for (const middleware of klass.middleware) {
    __facade_register__(middleware);
  }
  return class extends klass {
    #fetchDispatcher = (request, env, ctx) => {
      this.env = env;
      this.ctx = ctx;
      if (super.fetch === void 0) {
        throw new Error("Entrypoint class does not define a fetch() function.");
      }
      return super.fetch(request);
    };
    #dispatcher = (type, init) => {
      if (type === "scheduled" && super.scheduled !== void 0) {
        const controller = new __Facade_ScheduledController__(
          Date.now(),
          init.cron ?? "",
          () => {
          }
        );
        return super.scheduled(controller);
      }
    };
    fetch(request) {
      return __facade_invoke__(
        request,
        this.env,
        this.ctx,
        this.#dispatcher,
        this.#fetchDispatcher
      );
    }
  };
}
var WRAPPED_ENTRY;
if (typeof middleware_insertion_facade_default === "object") {
  WRAPPED_ENTRY = wrapExportedHandler(middleware_insertion_facade_default);
} else if (typeof middleware_insertion_facade_default === "function") {
  WRAPPED_ENTRY = wrapWorkerEntrypoint(middleware_insertion_facade_default);
}
var middleware_loader_entry_default = WRAPPED_ENTRY;
export {
  DeviceCoordinator,
  middleware_loader_entry_default as default
};
//# sourceMappingURL=index.js.map
