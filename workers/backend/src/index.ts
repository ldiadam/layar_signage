import { Router } from "itty-router";
import { registerAuthRoutes } from "./routes/auth";
import { registerDashboardRoutes } from "./routes/dashboard";
import { registerPlaylistRoutes } from "./routes/playlists";
import { registerUploadRoutes } from "./routes/uploads";
import { registerDeviceRoutes } from "./routes/devices";
import { registerScheduleRoutes } from "./routes/schedules";
import { json } from "./utils/response";
import type { Env } from "./types";

const router = Router();

router.get("/health", () => json({ status: "ok", timestamp: new Date().toISOString() }));

registerAuthRoutes(router);
registerDashboardRoutes(router);
registerPlaylistRoutes(router);
registerUploadRoutes(router);
registerDeviceRoutes(router);
registerScheduleRoutes(router);

router.options("*", () =>
  new Response(null, {
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Headers": "*",
      "Access-Control-Allow-Methods": "GET,POST,PUT,PATCH,DELETE,OPTIONS"
    }
  })
);

router.all("*", () => json({ message: "Not Found" }, { status: 404 }));

export default {
  fetch(request: Request, env: Env, ctx: ExecutionContext) {
    return router.handle(request, env, ctx);
  }
};

export class DeviceCoordinator implements DurableObject {
  state: DurableObjectState;
  env: Env;

  constructor(state: DurableObjectState, env: Env) {
    this.state = state;
    this.env = env;
  }

  async fetch(request: Request) {
    const url = new URL(request.url);

    if (request.method === "POST" && url.pathname === "/notify") {
      const body = (await request.json().catch(() => null)) as { deviceId?: string; event?: string } | null;
      if (!body?.deviceId || !body.event) {
        return json({ message: "Invalid payload" }, { status: 400 });
      }

      await this.state.storage.put(body.deviceId, body.event);
      return json({ ok: true });
    }

    if (request.method === "GET" && url.pathname.startsWith("/status/")) {
      const deviceId = url.pathname.split("/").pop();
      const event = await this.state.storage.get<string | undefined>(deviceId ?? "");
      return json({ deviceId, event: event ?? null });
    }

    return json({ message: "Not Found" }, { status: 404 });
  }
}
