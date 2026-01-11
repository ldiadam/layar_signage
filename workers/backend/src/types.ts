import type { DeviceEvent } from "shared";

export interface Env {
  DB: D1Database;
  MEDIA_BUCKET: R2Bucket;
  deviceCoordinator: DurableObjectNamespace;
  PUBSUB?: Queue;
  JWT_SECRET: string;
  TOKEN_TTL_SECONDS: string;
  MAX_FILE_SIZE_BYTES: string;
  ADMIN_SEED_TOKEN: string;
  PUBLIC_BASE_URL: string;
}

export interface AuthSession {
  userId: string;
  email: string;
  role: string;
  exp: number;
}

export interface DurableState {
  connections: Map<string, string>;
}

export type DeviceQueueEvent = DeviceEvent;
