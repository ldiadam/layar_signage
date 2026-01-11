import { error, json } from "../utils/response";
import { verifyPassword, hashPassword, generateSalt } from "../utils/password";
import { signJwt } from "../utils/jwt";
import type { Env } from "../types";

export function registerAuthRoutes(router: any) {
  router.post("/auth/login", async (request: Request, env: Env) => {
    const body = (await request.json().catch(() => null)) as { email?: string; password?: string } | null;
    if (!body?.email || !body?.password) {
      return error("Missing email or password", 400);
    }

    const stmt = env.DB.prepare("SELECT id, email, password_hash AS passwordHash, role FROM users WHERE email = ?").bind(
      body.email.toLowerCase()
    );
    const user = await stmt.first<{ id: string; email: string; passwordHash: string; role: string }>();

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
      'test',
      ttl
    );

    return json({ token, user: { id: user.id, email: user.email, role: user.role } });
  });

  router.post("/auth/bootstrap", async (request: Request, env: Env) => {
    const authHeader = request.headers.get("authorization");
    const token = authHeader?.replace(/^Bearer\s+/i, "");
    if (token !== env.ADMIN_SEED_TOKEN) {
      return error("Forbidden", 403);
    }

    const body = (await request.json().catch(() => null)) as { email?: string; password?: string } | null;
    if (!body?.email || !body?.password) {
      return error("Missing email or password", 400);
    }

    const existing = await env.DB.prepare("SELECT id FROM users WHERE email = ?")
      .bind(body.email.toLowerCase())
      .first();
    if (existing) {
      return error("User already exists", 409);
    }

    const userId = crypto.randomUUID();
    const salt = generateSalt();
    const passwordHash = await hashPassword(body.password, salt);
    const now = new Date().toISOString();

    await env.DB.prepare(
      "INSERT INTO users (id, email, password_hash, role, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)"
    )
      .bind(userId, body.email.toLowerCase(), passwordHash, "admin", now, now)
      .run();

    return json({ id: userId, email: body.email.toLowerCase(), role: "admin" }, { status: 201 });
  });

  router.get("/auth/me", async (request: Request, env: Env) => {
    const session = await authenticateRequest(request, env);
    if (!session) {
      return error("Unauthorized", 401);
    }
    return json({ user: { id: session.userId, email: session.email, role: session.role } });
  });
}

async function authenticateRequest(request: Request, env: Env) {
  const authorization = request.headers.get("authorization");
  if (!authorization) {
    return null;
  }
  const token = authorization.replace(/^Bearer\s+/i, "");
  const { verifyJwt } = await import("../utils/jwt");
  return verifyJwt(token, 'test');
}

export type AuthenticatedRequest = Awaited<ReturnType<typeof authenticateRequest>>;
export { authenticateRequest };
