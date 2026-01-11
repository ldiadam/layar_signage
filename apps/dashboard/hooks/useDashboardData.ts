"use client";

import useSWR from "swr";
import type { Device, DeviceEvent, MediaAsset, Playlist, Schedule } from "shared";
import { API_BASE } from "../lib/config";
import { useSession } from "../components/SessionProvider";

export interface DashboardData {
  playlists: Playlist[];
  media: MediaAsset[];
  schedules: Schedule[];
  devices: Device[];
  deviceEvents: DeviceEvent[];
}

async function fetchSummary(token: string): Promise<DashboardData> {
  const response = await fetch(`${API_BASE}/dashboard/summary`, {
    headers: { Authorization: `Bearer ${token}` }
  });

  if (!response.ok) {
    throw new Error("Failed to load dashboard data");
  }

  return response.json();
}

export function useDashboardData() {
  const { session } = useSession();
  const token = session?.token;

  return useSWR(token ? ["dashboard-summary", token] : null, ([, authToken]) => fetchSummary(authToken), {
    revalidateOnFocus: false
  });
}
