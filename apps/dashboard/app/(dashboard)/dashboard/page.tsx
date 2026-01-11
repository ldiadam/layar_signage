"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { UploadCard } from "../../../components/UploadCard";
import { CreatePlaylistDialog } from "../../../components/playlists/CreatePlaylistDialog";
import { useDashboardData } from "../../../hooks/useDashboardData";

const ONLINE_THRESHOLD_MS = 2 * 60 * 1000;

export default function DashboardPage() {
  const { data, error, isLoading, mutate } = useDashboardData();
  const [isCreateOpen, setCreateOpen] = useState(false);

  const playlistCount = data?.playlists.length ?? 0;
  const mediaCount = data?.media.length ?? 0;
  const activeSchedules = useMemo(
    () => data?.schedules.filter((schedule) => schedule.endAt === null) ?? [],
    [data?.schedules]
  );

  const deviceStatuses = useMemo(() => {
    if (!data?.devices) {
      return [];
    }
    const now = Date.now();
    return data.devices.map((device) => {
      const lastSeenTime = device.lastSeenAt ? new Date(device.lastSeenAt).getTime() : null;
      const isOnline = lastSeenTime !== null && now - lastSeenTime <= ONLINE_THRESHOLD_MS;
      const minutesSince = lastSeenTime !== null ? Math.round((now - lastSeenTime) / 60000) : null;
      return {
        ...device,
        isOnline,
        minutesSince,
        lastSeenLabel: device.lastSeenAt ? new Date(device.lastSeenAt).toLocaleString() : "Never"
      };
    });
  }, [data?.devices]);

  const onlineCount = deviceStatuses.filter((device) => device.isOnline).length;
  const totalDevices = deviceStatuses.length;

  const recentHeartbeats = useMemo(() => {
    if (!data?.deviceEvents) {
      return [];
    }
    return data.deviceEvents
      .filter((event) => event.type === "HEARTBEAT")
      .slice(0, 10);
  }, [data?.deviceEvents]);

  if (error) {
    return (
      <div className="card">
        <h1 style={{ fontSize: "1.5rem", marginBottom: "0.5rem" }}>Dashboard unavailable</h1>
        <p style={{ opacity: 0.7 }}>{error.message}</p>
      </div>
    );
  }

  if (isLoading || !data) {
    return (
      <div className="card">
        <p>Loading your signage data…</p>
      </div>
    );
  }

  const recentPlaylists = data.playlists.slice(0, 5);
  const recentMedia = data.media.slice(0, 5);

  return (
    <div style={{ display: "grid", gap: "1.5rem" }}>
      <div className="card" style={{ display: "grid", gap: "1.5rem" }}>
        <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <h2 style={{ fontSize: "2rem", margin: 0 }}>Control room</h2>
            <p style={{ opacity: 0.8 }}>Monitor playlists, media, schedules, and device health from one place.</p>
          </div>
          <button className="button" onClick={() => setCreateOpen(true)}>
            New playlist
          </button>
        </header>

        <section style={{ display: "grid", gap: "1rem", gridTemplateColumns: "repeat(auto-fit, minmax(12rem, 1fr))" }}>
          <StatCard label="Playlists" value={playlistCount.toString()} />
          <StatCard label="Media files" value={mediaCount.toString()} />
          <StatCard label="Devices online" value={`${onlineCount}/${totalDevices}`} />
          <StatCard label="Active schedules" value={activeSchedules.length.toString()} />
        </section>

        <section style={{ display: "grid", gap: "1.5rem" }}>
          <div>
            <SectionHeader title="Recent playlists" href="/playlists" hrefLabel="View all" />
            <table className="table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Status</th>
                  <th>Items</th>
                  <th>Updated</th>
                </tr>
              </thead>
              <tbody>
                {recentPlaylists.map((playlist) => (
                  <tr key={playlist.id}>
                    <td>
                      <Link href={`/playlists/${playlist.id}`}>{playlist.name}</Link>
                    </td>
                    <td>
                      <span className="tag">{playlist.isActive ? "Active" : "Draft"}</span>
                    </td>
                    <td>{playlist.items.length}</td>
                    <td>{new Date(playlist.updatedAt).toLocaleString()}</td>
                  </tr>
                ))}
                {recentPlaylists.length === 0 && (
                  <tr>
                    <td colSpan={4} style={{ opacity: 0.7, textAlign: "center" }}>
                      No playlists yet — upload media and create your first sequence.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div>
            <SectionHeader title="Latest media uploads" href="/media" hrefLabel="Go to library" />
            <table className="table">
              <thead>
                <tr>
                  <th>File</th>
                  <th>Type</th>
                  <th>Size</th>
                  <th>Uploaded</th>
                </tr>
              </thead>
              <tbody>
                {recentMedia.map((asset) => (
                  <tr key={asset.id}>
                    <td>{asset.filename}</td>
                    <td>{asset.kind}</td>
                    <td>{(asset.sizeBytes / 1024 / 1024).toFixed(1)} MB</td>
                    <td>{new Date(asset.createdAt).toLocaleString()}</td>
                  </tr>
                ))}
                {recentMedia.length === 0 && (
                  <tr>
                    <td colSpan={4} style={{ opacity: 0.7, textAlign: "center" }}>
                      Upload visuals to begin building playlists.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div>
            <SectionHeader title="Device health" href="/devices" hrefLabel="Manage devices" />
            <table className="table">
              <thead>
                <tr>
                  <th>Device</th>
                  <th>Status</th>
                  <th>Last seen</th>
                  <th>Updated</th>
                </tr>
              </thead>
              <tbody>
                {deviceStatuses.map((device) => (
                  <tr key={device.id}>
                    <td>{device.name}</td>
                    <td>
                      <span
                        className="tag"
                        style={{
                          background: device.isOnline ? "rgba(34, 197, 94, 0.15)" : "rgba(248, 113, 113, 0.12)",
                          color: device.isOnline ? "#bbf7d0" : "#fecaca"
                        }}
                      >
                        {device.isOnline ? "Online" : "Offline"}
                      </span>
                    </td>
                    <td>
                      {device.lastSeenLabel}
                      {device.minutesSince !== null && (
                        <span style={{ display: "block", opacity: 0.6, fontSize: "0.8rem" }}>
                          {device.minutesSince === 0 ? "Just now" : `${device.minutesSince} min ago`}
                        </span>
                      )}
                    </td>
                    <td>{new Date(device.updatedAt).toLocaleString()}</td>
                  </tr>
                ))}
                {deviceStatuses.length === 0 && (
                  <tr>
                    <td colSpan={4} style={{ opacity: 0.7, textAlign: "center" }}>
                      No devices registered yet. Use the Devices tab to create credentials.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div>
            <h3 style={{ margin: "0 0 0.75rem" }}>Recent heartbeats</h3>
            <table className="table">
              <thead>
                <tr>
                  <th>Device</th>
                  <th>Playlist</th>
                  <th>Timestamp</th>
                </tr>
              </thead>
              <tbody>
                {recentHeartbeats.map((event) => {
                  const device = data.devices.find((item) => item.id === event.deviceId);
                  return (
                    <tr key={event.id ?? `${event.deviceId}-${event.timestamp}`}>
                      <td>{device?.name ?? event.deviceId}</td>
                      <td>{event.playlistId ?? "—"}</td>
                      <td>{new Date(event.timestamp).toLocaleString()}</td>
                    </tr>
                  );
                })}
                {recentHeartbeats.length === 0 && (
                  <tr>
                    <td colSpan={3} style={{ opacity: 0.7, textAlign: "center" }}>
                      Heartbeat queue empty. Once players come online you will see pings every minute.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      <UploadCard />

      {isCreateOpen && (
        <CreatePlaylistDialog
          media={data.media}
          onClose={() => setCreateOpen(false)}
          onCreated={() => {
            setCreateOpen(false);
            mutate();
          }}
        />
      )}
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="card" style={{ padding: "1.25rem" }}>
      <p style={{ opacity: 0.7, marginBottom: "0.5rem" }}>{label}</p>
      <p style={{ fontSize: "1.75rem", fontWeight: 600 }}>{value}</p>
    </div>
  );
}

function SectionHeader({ title, href, hrefLabel }: { title: string; href: string; hrefLabel: string }) {
  return (
    <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.75rem" }}>
      <h3 style={{ margin: 0 }}>{title}</h3>
      <Link href={href} style={{ fontSize: "0.9rem", opacity: 0.75 }}>
        {hrefLabel}
      </Link>
    </header>
  );
}
