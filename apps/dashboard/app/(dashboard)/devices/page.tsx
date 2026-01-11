"use client";

import { useMemo, useState } from "react";
import { API_BASE } from "../../../lib/config";
import { useSession } from "../../../components/SessionProvider";
import { useDashboardData } from "../../../hooks/useDashboardData";

const ONLINE_THRESHOLD_MS = 2 * 60 * 1000;

interface RegisterResult {
  deviceId: string;
  authToken: string;
}

export default function DevicesPage() {
  const { session } = useSession();
  const token = session?.token;
  const { data, error, isLoading, mutate } = useDashboardData();

  const [registerName, setRegisterName] = useState("");
  const [registerDeviceId, setRegisterDeviceId] = useState("");
  const [registerAuthToken, setRegisterAuthToken] = useState("");
  const [registerResult, setRegisterResult] = useState<RegisterResult | null>(null);
  const [registerMessage, setRegisterMessage] = useState<string | null>(null);
  const [isRegistering, setRegistering] = useState(false);

  const [editDeviceId, setEditDeviceId] = useState<string | null>(null);
  const [editDeviceName, setEditDeviceName] = useState("");
  const [editDeviceActive, setEditDeviceActive] = useState(true);
  const [deviceMessage, setDeviceMessage] = useState<string | null>(null);
  const [deviceMessageIsError, setDeviceMessageIsError] = useState(false);
  const [isUpdatingDevice, setUpdatingDevice] = useState(false);
  const [isRemovingDevice, setRemovingDevice] = useState<string | null>(null);

  const [heartbeatDeviceId, setHeartbeatDeviceId] = useState("");
  const [heartbeatToken, setHeartbeatToken] = useState("");
  const [heartbeatPlaylistId, setHeartbeatPlaylistId] = useState("");
  const [heartbeatMessage, setHeartbeatMessage] = useState<string | null>(null);
  const [isSendingHeartbeat, setSendingHeartbeat] = useState(false);

  const [playlistDeviceId, setPlaylistDeviceId] = useState("");
  const [playlistToken, setPlaylistToken] = useState("");
  const [playlistResponse, setPlaylistResponse] = useState<string | null>(null);
  const [isFetchingPlaylist, setFetchingPlaylist] = useState(false);

  const [scheduleDeviceId, setScheduleDeviceId] = useState("");
  const [schedulePlaylistId, setSchedulePlaylistId] = useState("");
  const [scheduleStartAt, setScheduleStartAt] = useState("");
  const [scheduleEndAt, setScheduleEndAt] = useState("");
  const [scheduleMessage, setScheduleMessage] = useState<string | null>(null);
  const [scheduleIsError, setScheduleIsError] = useState(false);
  const [isCreatingSchedule, setCreatingSchedule] = useState(false);
  const [isDeletingSchedule, setDeletingSchedule] = useState<string | null>(null);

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

  const heartbeatLog = useMemo(() => {
    if (!data?.deviceEvents) {
      return [];
    }
    return data.deviceEvents.filter((event) => event.type === "HEARTBEAT").slice(0, 25);
  }, [data?.deviceEvents]);

  const playlistLookup = useMemo(() => {
    const map = new Map<string, string>();
    data?.playlists.forEach((playlist) => map.set(playlist.id, playlist.name));
    return map;
  }, [data?.playlists]);

  const schedules = useMemo(() => data?.schedules ?? [], [data?.schedules]);

  const handleEditDevice = (device: (typeof deviceStatuses)[number]) => {
    setEditDeviceId(device.id);
    setEditDeviceName(device.name);
    setEditDeviceActive(device.isActive);
    setDeviceMessage(null);
    setDeviceMessageIsError(false);
  };

  const handleCancelDeviceEdit = () => {
    setEditDeviceId(null);
    setEditDeviceName("");
    setEditDeviceActive(true);
    setDeviceMessage(null);
    setDeviceMessageIsError(false);
  };

  const handleUpdateDevice = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editDeviceId) {
      return;
    }
    setUpdatingDevice(true);
    setDeviceMessage(null);
    setDeviceMessageIsError(false);

    try {
      if (!token) {
        throw new Error("Session expired");
      }

      const response = await fetch(`${API_BASE}/devices/${editDeviceId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ name: editDeviceName, isActive: editDeviceActive })
      });

      if (!response.ok) {
        const body = await response.json().catch(() => ({}));
        throw new Error(body?.message ?? "Failed to update device");
      }

      setDeviceMessage("Device updated");
      setDeviceMessageIsError(false);
      await mutate();
      handleCancelDeviceEdit();
    } catch (updateError) {
      setDeviceMessageIsError(true);
      setDeviceMessage(updateError instanceof Error ? updateError.message : "Unexpected error");
    } finally {
      setUpdatingDevice(false);
    }
  };

  const handleDeleteDevice = async (deviceId: string) => {
    if (!window.confirm("Delete this device? Any schedules assigned will also be removed.")) {
      return;
    }

    setRemovingDevice(deviceId);
    setDeviceMessage(null);
    setDeviceMessageIsError(false);

    try {
      if (!token) {
        throw new Error("Session expired");
      }

      const response = await fetch(`${API_BASE}/devices/${deviceId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` }
      });

      if (!response.ok) {
        const body = await response.json().catch(() => ({}));
        throw new Error(body?.message ?? "Failed to delete device");
      }

      setDeviceMessage("Device deleted");
      setDeviceMessageIsError(false);
      await mutate();
      if (editDeviceId === deviceId) {
        handleCancelDeviceEdit();
      }
    } catch (deleteError) {
      setDeviceMessageIsError(true);
      setDeviceMessage(deleteError instanceof Error ? deleteError.message : "Unexpected error");
    } finally {
      setRemovingDevice(null);
    }
  };

  const handleRegister = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setRegistering(true);
    setRegisterMessage(null);
    setRegisterResult(null);

    try {
      if (!token) {
        throw new Error("Session expired");
      }

      const response = await fetch(`${API_BASE}/devices/register`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          name: registerName,
          deviceId: registerDeviceId || undefined,
          authToken: registerAuthToken || undefined
        })
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data?.message ?? "Failed to register device");
      }

      const data = (await response.json()) as RegisterResult;
      setRegisterResult(data);
      setRegisterMessage("Device registered successfully. Share the credentials below with the installer.");
      setRegisterName("");
      setRegisterDeviceId("");
      setRegisterAuthToken("");
      mutate();
    } catch (registerError) {
      setRegisterMessage(registerError instanceof Error ? registerError.message : "Unexpected error");
    } finally {
      setRegistering(false);
    }
  };

  const handleCreateSchedule = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setCreatingSchedule(true);
    setScheduleMessage(null);
    setScheduleIsError(false);

    try {
      if (!token) {
        throw new Error("Session expired");
      }

      if (!scheduleDeviceId || !schedulePlaylistId || !scheduleStartAt) {
        throw new Error("Device, playlist, and start time are required");
      }

      const startIso = new Date(scheduleStartAt).toISOString();
      const endIso = scheduleEndAt ? new Date(scheduleEndAt).toISOString() : null;

      const response = await fetch(`${API_BASE}/schedules`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          deviceId: scheduleDeviceId,
          playlistId: schedulePlaylistId,
          startAt: startIso,
          endAt: endIso
        })
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data?.message ?? "Failed to create schedule");
      }

      setScheduleMessage("Schedule saved");
      setScheduleIsError(false);
      setScheduleDeviceId("");
      setSchedulePlaylistId("");
      setScheduleStartAt("");
      setScheduleEndAt("");
      mutate();
    } catch (scheduleError) {
      setScheduleIsError(true);
      setScheduleMessage(scheduleError instanceof Error ? scheduleError.message : "Unexpected error");
    } finally {
      setCreatingSchedule(false);
    }
  };

  const handleDeleteSchedule = async (scheduleId: string) => {
    setDeletingSchedule(scheduleId);
    setScheduleMessage(null);
    setScheduleIsError(false);
    try {
      if (!token) {
        throw new Error("Session expired");
      }

      const response = await fetch(`${API_BASE}/schedules/${scheduleId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` }
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data?.message ?? "Failed to remove schedule");
      }

      setScheduleMessage("Schedule removed");
      setScheduleIsError(false);
      mutate();
    } catch (deleteError) {
      setScheduleIsError(true);
      setScheduleMessage(deleteError instanceof Error ? deleteError.message : "Unexpected error");
    } finally {
      setDeletingSchedule(null);
    }
  };

  const handleHeartbeat = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSendingHeartbeat(true);
    setHeartbeatMessage(null);

    try {
      const response = await fetch(`${API_BASE}/devices/heartbeat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          deviceId: heartbeatDeviceId,
          authToken: heartbeatToken,
          playlistId: heartbeatPlaylistId || undefined
        })
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data?.message ?? "Heartbeat failed");
      }

      setHeartbeatMessage("Heartbeat recorded successfully.");
      mutate();
    } catch (heartbeatError) {
      setHeartbeatMessage(heartbeatError instanceof Error ? heartbeatError.message : "Unexpected error");
    } finally {
      setSendingHeartbeat(false);
    }
  };

  const handleFetchPlaylist = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFetchingPlaylist(true);
    setPlaylistResponse(null);

    try {
      const response = await fetch(`${API_BASE}/devices/${playlistDeviceId}/playlist`, {
        headers: {
          "x-device-token": playlistToken
        }
      });

      const bodyText = await response.text();
      setPlaylistResponse(bodyText);
    } catch (fetchError) {
      setPlaylistResponse(fetchError instanceof Error ? fetchError.message : "Unexpected error");
    } finally {
      setFetchingPlaylist(false);
    }
  };

  if (error) {
    return (
      <div className="card" style={{ border: "1px solid rgba(248, 113, 113, 0.35)" }}>
        <h2 style={{ margin: 0, marginBottom: "0.5rem" }}>Unable to load device data</h2>
        <p style={{ opacity: 0.7 }}>{error.message}</p>
      </div>
    );
  }

  if (isLoading && !data) {
    return (
      <div className="card">
        <p>Loading devices…</p>
      </div>
    );
  }

  return (
    <div style={{ display: "grid", gap: "1.5rem" }}>
      {data && (
        <>
          <section className="card" style={{ display: "grid", gap: "1rem" }}>
            <div>
              <h2 style={{ margin: 0 }}>Registered devices</h2>
              <p style={{ opacity: 0.7 }}>Online status is considered stale if a heartbeat hasn’t arrived in the last two minutes.</p>
            </div>
            <table className="table">
              <thead>
                <tr>
                  <th>Device</th>
                  <th>Status</th>
                  <th>Last seen</th>
                  <th>Created</th>
                  <th style={{ width: "1%" }}></th>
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
                    <td>{new Date(device.createdAt).toLocaleString()}</td>
                    <td style={{ display: "flex", gap: "0.5rem", justifyContent: "flex-end" }}>
                      <button
                        type="button"
                        className="button"
                        onClick={() => handleEditDevice(device)}
                        style={{ padding: "0.35rem 0.9rem" }}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="button"
                        onClick={() => handleDeleteDevice(device.id)}
                        disabled={isRemovingDevice === device.id}
                        style={{ background: "rgba(248, 113, 113, 0.12)", color: "#fecaca", padding: "0.35rem 0.9rem" }}
                      >
                        {isRemovingDevice === device.id ? "Removing…" : "Delete"}
                      </button>
                    </td>
                  </tr>
                ))}
                {deviceStatuses.length === 0 && (
                  <tr>
                    <td colSpan={5} style={{ opacity: 0.7, textAlign: "center" }}>
                      No devices registered yet. Use the form below to create one.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
            {deviceMessage && !editDeviceId && (
              <p style={{ color: deviceMessageIsError ? "#f87171" : "#34d399" }}>{deviceMessage}</p>
            )}
          </section>

          <section className="card" style={{ display: "grid", gap: "1rem" }}>
            <div>
              <h2 style={{ margin: 0 }}>Heartbeat feed</h2>
              <p style={{ opacity: 0.7 }}>Last 25 entries recorded in <code>device_events</code>.</p>
            </div>
            <table className="table">
              <thead>
                <tr>
                  <th>Device</th>
                  <th>Playlist</th>
                  <th>Timestamp</th>
                </tr>
              </thead>
              <tbody>
                {heartbeatLog.map((event) => {
                  const device = data.devices.find((item) => item.id === event.deviceId);
                  return (
                    <tr key={event.id ?? `${event.deviceId}-${event.timestamp}`}>
                      <td>{device?.name ?? event.deviceId}</td>
                      <td>{event.playlistId ?? "—"}</td>
                      <td>{new Date(event.timestamp).toLocaleString()}</td>
                    </tr>
                  );
                })}
                {heartbeatLog.length === 0 && (
                  <tr>
                    <td colSpan={3} style={{ opacity: 0.7, textAlign: "center" }}>
                      No heartbeats recorded yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </section>
        </>
      )}

      <section className="card" style={{ display: "grid", gap: "1rem" }}>
        <div>
          <h2 style={{ margin: 0 }}>Register a device</h2>
          <p style={{ opacity: 0.7 }}>Generates credentials via <code>POST /devices/register</code>.</p>
        </div>
        <form onSubmit={handleRegister} style={{ display: "grid", gap: "0.75rem" }}>
          <label>
            <span style={{ display: "block", marginBottom: "0.3rem" }}>Name</span>
            <input className="input" required value={registerName} onChange={(event) => setRegisterName(event.target.value)} placeholder="Lobby TV" />
          </label>
          <label>
            <span style={{ display: "block", marginBottom: "0.3rem" }}>Device ID (optional)</span>
            <input
              className="input"
              value={registerDeviceId}
              onChange={(event) => setRegisterDeviceId(event.target.value)}
              placeholder="Leave blank to auto-generate"
            />
          </label>
          <label>
            <span style={{ display: "block", marginBottom: "0.3rem" }}>Auth token (optional)</span>
            <input
              className="input"
              value={registerAuthToken}
              onChange={(event) => setRegisterAuthToken(event.target.value)}
              placeholder="Leave blank to auto-generate"
            />
          </label>
          {registerMessage && <p style={{ color: registerResult ? "#34d399" : "#f87171" }}>{registerMessage}</p>}
          <button className="button" type="submit" disabled={isRegistering || !token}>
            {isRegistering ? "Registering…" : "Register device"}
          </button>
        </form>
        {registerResult && (
          <div style={{ padding: "1rem", borderRadius: "0.75rem", background: "rgba(30, 64, 175, 0.25)", border: "1px solid rgba(59, 130, 246, 0.4)" }}>
            <p style={{ marginBottom: "0.5rem", fontWeight: 600 }}>Device credentials</p>
            <p style={{ margin: "0.25rem 0" }}>
              Device ID: <code>{registerResult.deviceId}</code>
            </p>
            <p style={{ margin: "0.25rem 0" }}>
              Auth token: <code>{registerResult.authToken}</code>
            </p>
            <p style={{ opacity: 0.7, marginTop: "0.5rem" }}>Provide these to the installer or paste them into the player setup screen.</p>
          </div>
        )}
      </section>

      {editDeviceId && (
        <section className="card" style={{ display: "grid", gap: "1rem" }}>
          <div>
            <h2 style={{ margin: 0 }}>Edit device</h2>
            <p style={{ opacity: 0.7 }}>Update the display name or toggle whether the device is active.</p>
          </div>
          <form onSubmit={handleUpdateDevice} style={{ display: "grid", gap: "0.75rem" }}>
            <label>
              <span style={{ display: "block", marginBottom: "0.3rem" }}>Name</span>
              <input className="input" required value={editDeviceName} onChange={(event) => setEditDeviceName(event.target.value)} />
            </label>
            <label style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <input type="checkbox" checked={editDeviceActive} onChange={(event) => setEditDeviceActive(event.target.checked)} />
              <span>Active</span>
            </label>
            {deviceMessage && (
              <p style={{ color: deviceMessageIsError ? "#f87171" : "#34d399" }}>{deviceMessage}</p>
            )}
            <div style={{ display: "flex", gap: "0.5rem" }}>
              <button className="button" type="submit" disabled={isUpdatingDevice || !token}>
                {isUpdatingDevice ? "Saving…" : "Save changes"}
              </button>
              <button
                className="button"
                type="button"
                onClick={handleCancelDeviceEdit}
                style={{ background: "rgba(148, 163, 184, 0.12)", color: "#f8fafc" }}
              >
                Cancel
              </button>
            </div>
          </form>
        </section>
      )}

      <section className="card" style={{ display: "grid", gap: "1rem" }}>
        <div>
          <h2 style={{ margin: 0 }}>Assign playlist to device</h2>
          <p style={{ opacity: 0.7 }}>Creates schedule rows via <code>POST /schedules</code>; active playlist is chosen by start/end timestamps.</p>
        </div>
        <form onSubmit={handleCreateSchedule} style={{ display: "grid", gap: "0.75rem" }}>
          <label>
            <span style={{ display: "block", marginBottom: "0.3rem" }}>Device</span>
            <select
              className="input"
              required
              value={scheduleDeviceId}
              onChange={(event) => setScheduleDeviceId(event.target.value)}
            >
              <option value="">Select device</option>
              {deviceStatuses.map((device) => (
                <option key={device.id} value={device.id}>
                  {device.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span style={{ display: "block", marginBottom: "0.3rem" }}>Playlist</span>
            <select
              className="input"
              required
              value={schedulePlaylistId}
              onChange={(event) => setSchedulePlaylistId(event.target.value)}
            >
              <option value="">Select playlist</option>
              {data?.playlists.map((playlist) => (
                <option key={playlist.id} value={playlist.id}>
                  {playlist.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span style={{ display: "block", marginBottom: "0.3rem" }}>Start time</span>
            <input
              className="input"
              type="datetime-local"
              required
              value={scheduleStartAt}
              onChange={(event) => setScheduleStartAt(event.target.value)}
            />
          </label>
          <label>
            <span style={{ display: "block", marginBottom: "0.3rem" }}>End time (optional)</span>
            <input
              className="input"
              type="datetime-local"
              value={scheduleEndAt}
              onChange={(event) => setScheduleEndAt(event.target.value)}
            />
          </label>
          {scheduleMessage && (
            <p style={{ color: scheduleIsError ? "#f87171" : "#34d399" }}>{scheduleMessage}</p>
          )}
          <button className="button" type="submit" disabled={isCreatingSchedule}>
            {isCreatingSchedule ? "Saving…" : "Create schedule"}
          </button>
        </form>

        <div>
          <h3 style={{ margin: "0.5rem 0" }}>Existing schedules</h3>
          <table className="table">
            <thead>
              <tr>
                <th>Device</th>
                <th>Playlist</th>
                <th>Start</th>
                <th>End</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {schedules.map((schedule) => {
                const deviceName = deviceStatuses.find((device) => device.id === schedule.deviceId)?.name ?? schedule.deviceId;
                const playlistName = playlistLookup.get(schedule.playlistId) ?? schedule.playlistId;
                return (
                  <tr key={schedule.id}>
                    <td>{deviceName}</td>
                    <td>{playlistName}</td>
                    <td>{new Date(schedule.startAt).toLocaleString()}</td>
                    <td>{schedule.endAt ? new Date(schedule.endAt).toLocaleString() : "—"}</td>
                    <td style={{ textAlign: "right" }}>
                      <button
                        type="button"
                        className="button"
                        onClick={() => handleDeleteSchedule(schedule.id)}
                        disabled={isDeletingSchedule === schedule.id}
                        style={{ background: "rgba(248, 113, 113, 0.12)", color: "#fecaca", padding: "0.35rem 0.9rem" }}
                      >
                        {isDeletingSchedule === schedule.id ? "Removing…" : "Remove"}
                      </button>
                    </td>
                  </tr>
                );
              })}
              {schedules.length === 0 && (
                <tr>
                  <td colSpan={5} style={{ opacity: 0.7, textAlign: "center" }}>
                    No schedules defined yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="card" style={{ display: "grid", gap: "1rem" }}>
        <div>
          <h2 style={{ margin: 0 }}>Heartbeat tester</h2>
          <p style={{ opacity: 0.7 }}>Simulate <code>POST /devices/heartbeat</code> to ensure the Worker records activity.</p>
        </div>
        <form onSubmit={handleHeartbeat} style={{ display: "grid", gap: "0.75rem" }}>
          <label>
            <span style={{ display: "block", marginBottom: "0.3rem" }}>Device ID</span>
            <input className="input" required value={heartbeatDeviceId} onChange={(event) => setHeartbeatDeviceId(event.target.value)} />
          </label>
          <label>
            <span style={{ display: "block", marginBottom: "0.3rem" }}>Auth token</span>
            <input className="input" required value={heartbeatToken} onChange={(event) => setHeartbeatToken(event.target.value)} />
          </label>
          <label>
            <span style={{ display: "block", marginBottom: "0.3rem" }}>Playlist ID (optional)</span>
            <input className="input" value={heartbeatPlaylistId} onChange={(event) => setHeartbeatPlaylistId(event.target.value)} />
          </label>
          {heartbeatMessage && <p style={{ color: heartbeatMessage.includes("success") ? "#34d399" : "#f87171" }}>{heartbeatMessage}</p>}
          <button className="button" type="submit" disabled={isSendingHeartbeat}>
            {isSendingHeartbeat ? "Sending…" : "Send heartbeat"}
          </button>
        </form>
      </section>

      <section className="card" style={{ display: "grid", gap: "1rem" }}>
        <div>
          <h2 style={{ margin: 0 }}>Playlist preview</h2>
          <p style={{ opacity: 0.7 }}>Fetch <code>GET /devices/:deviceId/playlist</code> using a device token.</p>
        </div>
        <form onSubmit={handleFetchPlaylist} style={{ display: "grid", gap: "0.75rem" }}>
          <label>
            <span style={{ display: "block", marginBottom: "0.3rem" }}>Device ID</span>
            <input className="input" required value={playlistDeviceId} onChange={(event) => setPlaylistDeviceId(event.target.value)} />
          </label>
          <label>
            <span style={{ display: "block", marginBottom: "0.3rem" }}>Device auth token</span>
            <input className="input" required value={playlistToken} onChange={(event) => setPlaylistToken(event.target.value)} />
          </label>
          <button className="button" type="submit" disabled={isFetchingPlaylist}>
            {isFetchingPlaylist ? "Fetching…" : "Fetch playlist"}
          </button>
        </form>
        {playlistResponse && (
          <pre
            style={{
              maxHeight: "260px",
              overflowY: "auto",
              background: "rgba(15, 23, 42, 0.65)",
              padding: "1rem",
              borderRadius: "0.75rem",
              border: "1px solid rgba(71, 85, 105, 0.5)",
              fontSize: "0.85rem"
            }}
          >
            {playlistResponse}
          </pre>
        )}
      </section>
    </div>
  );
}
