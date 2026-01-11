"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import useSWR from "swr";
import { useState } from "react";
import type { Playlist } from "shared";
import { API_BASE } from "../../../../lib/config";
import { useDashboardData } from "../../../../hooks/useDashboardData";
import { useSession } from "../../../../components/SessionProvider";

export default function PlaylistDetailPage() {
  const params = useParams<{ id: string }>();
  const playlistId = params?.id;
  const { session } = useSession();
  const { data: dashboard } = useDashboardData();


  const [addMediaId, setAddMediaId] = useState("");
  const [addDuration, setAddDuration] = useState(10);
  const [itemMessage, setItemMessage] = useState<string | null>(null);
  const [itemMessageIsError, setItemMessageIsError] = useState(false);
  const [isAddingItem, setAddingItem] = useState(false);
  const [removingItemId, setRemovingItemId] = useState<string | null>(null);

  const handleAddItem = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!playlistId) {
      return;
    }
    setAddingItem(true);
    setItemMessage(null);
    setItemMessageIsError(false);

    try {
      if (!session?.token) {
        throw new Error("Session expired");
      }
      const response = await fetch(`${API_BASE}/playlists/${playlistId}/items`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.token}`
        },
        body: JSON.stringify({ mediaId: addMediaId, durationSeconds: addDuration })
      });

      if (!response.ok) {
        const body = await response.json().catch(() => ({}));
        throw new Error(body?.message ?? "Failed to add item");
      }

      setItemMessage("Item added");
      setItemMessageIsError(false);
      setAddMediaId("");
      setAddDuration(10);
      await mutate();
    } catch (error) {
      setItemMessageIsError(true);
      setItemMessage(error instanceof Error ? error.message : "Unexpected error");
    } finally {
      setAddingItem(false);
    }
  };

  const handleRemoveItem = async (itemId: string) => {
    if (!playlistId || !itemId) {
      return;
    }
    setRemovingItemId(itemId);
    setItemMessage(null);
    setItemMessageIsError(false);

    try {
      if (!session?.token) {
        throw new Error("Session expired");
      }
      const response = await fetch(`${API_BASE}/playlists/${playlistId}/items/${itemId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${session.token}` }
      });

      if (!response.ok) {
        const body = await response.json().catch(() => ({}));
        throw new Error(body?.message ?? "Failed to remove item");
      }

      setItemMessage("Item removed");
      setItemMessageIsError(false);
      await mutate();
    } catch (error) {
      setItemMessageIsError(true);
      setItemMessage(error instanceof Error ? error.message : "Unexpected error");
    } finally {
      setRemovingItemId(null);
    }
  };

  const { data, error, isLoading, mutate } = useSWR(
    session?.token && playlistId ? ["playlist", playlistId, session.token] : null,
    ([, id, token]) => fetchPlaylist(id, token)
  );

  if (error) {
    return (
      <div className="card">
        <h2 style={{ marginBottom: "0.5rem" }}>Unable to load playlist</h2>
        <p style={{ opacity: 0.7 }}>{error.message}</p>
      </div>
    );
  }

  if (isLoading || !data) {
    return (
      <div className="card">
        <p>Loading playlist…</p>
      </div>
    );
  }

  const mediaMap = new Map<string, { filename: string; kind: string }>();
  dashboard?.media.forEach((asset) => {
    mediaMap.set(asset.id, { filename: asset.filename, kind: asset.kind });
  });

  return (
    <div className="card" style={{ display: "grid", gap: "1.5rem" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div>
          <h2 style={{ margin: 0 }}>{data.name}</h2>
          <p style={{ opacity: 0.7 }}>Playlist ID: <code>{data.id}</code></p>
        </div>
        <Link href="/playlists" style={{ opacity: 0.7 }}>Back to playlists</Link>
      </div>

      <section style={{ display: "grid", gap: "0.75rem", gridTemplateColumns: "repeat(auto-fit, minmax(12rem, 1fr))" }}>
        <InfoCard label="Status" value={data.isActive ? "Active" : "Draft"} />
        <InfoCard label="Items" value={data.items.length.toString()} />
        <InfoCard label="Created" value={new Date(data.createdAt).toLocaleString()} />
        <InfoCard label="Updated" value={new Date(data.updatedAt).toLocaleString()} />
      </section>

      <section style={{ marginTop: "1.5rem" }}>
        <h3 style={{ marginBottom: "0.5rem" }}>Add item</h3>
        <form onSubmit={handleAddItem} style={{ display: "grid", gap: "0.75rem", maxWidth: "420px" }}>
          <label>
            <span style={{ display: "block", marginBottom: "0.3rem" }}>Media</span>
            <select
              className="input"
              required
              value={addMediaId}
              onChange={(event) => setAddMediaId(event.target.value)}
            >
              <option value="">Select media</option>
              {(dashboard?.media ?? []).map((asset) => (
                <option key={asset.id} value={asset.id}>
                  {asset.filename}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span style={{ display: "block", marginBottom: "0.3rem" }}>Duration (seconds)</span>
            <input
              className="input"
              type="number"
              min={5}
              value={addDuration}
              onChange={(event) => setAddDuration(Number(event.target.value) || 10)}
            />
          </label>
          {itemMessage && (
            <p style={{ color: itemMessageIsError ? "#f87171" : "#34d399" }}>{itemMessage}</p>
          )}
          <button className="button" type="submit" disabled={isAddingItem || !session?.token}>
            {isAddingItem ? "Adding…" : "Add to playlist"}
          </button>
        </form>
      </section>

      <section>
        <h3 style={{ marginBottom: "0.75rem" }}>Sequence</h3>
        <table className="table">
          <thead>
            <tr>
              <th>#</th>
              <th>Media</th>
              <th>Kind</th>
              <th>Duration</th>
              <th style={{ width: "1%" }}></th>
            </tr>
          </thead>
          <tbody>
            {data.items.map((item, index) => {
              const media = mediaMap.get(item.mediaId);
              const internalId = item.id ?? `${item.mediaId}-${index}`;
              return (
                <tr key={internalId}>
                  <td>{index + 1}</td>
                  <td>{media?.filename ?? item.mediaId}</td>
                  <td>{media?.kind ?? "—"}</td>
                  <td>{item.durationSeconds}s</td>
                  <td style={{ textAlign: "right" }}>
                    <button
                      type="button"
                      className="button"
                      onClick={() => item.id && handleRemoveItem(item.id)}
                      disabled={!item.id || removingItemId === item.id}
                      style={{ background: "rgba(248, 113, 113, 0.12)", color: "#fecaca", padding: "0.35rem 0.9rem" }}
                    >
                      {removingItemId === item.id ? "Removing…" : "Remove"}
                    </button>
                  </td>
                </tr>
              );
            })}
            {data.items.length === 0 && (
              <tr>
                <td colSpan={4} style={{ opacity: 0.7, textAlign: "center" }}>
                  No items yet. Use the playlist creation dialog to seed items.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </section>

      <section style={{ marginTop: "1.5rem" }}>
        <h3 style={{ marginBottom: "0.5rem" }}>Add item</h3>
        <form onSubmit={handleAddItem} style={{ display: "grid", gap: "0.75rem", maxWidth: "420px" }}>
          <label>
            <span style={{ display: "block", marginBottom: "0.3rem" }}>Media</span>
            <select
              className="input"
              required
              value={addMediaId}
              onChange={(event) => setAddMediaId(event.target.value)}
            >
              <option value="">Select media</option>
              {(dashboard?.media ?? []).map((asset) => (
                <option key={asset.id} value={asset.id}>
                  {asset.filename}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span style={{ display: "block", marginBottom: "0.3rem" }}>Duration (seconds)</span>
            <input
              className="input"
              type="number"
              min={5}
              value={addDuration}
              onChange={(event) => setAddDuration(Number(event.target.value) || 10)}
            />
          </label>
          {itemMessage && (
            <p style={{ color: itemMessageIsError ? "#f87171" : "#34d399" }}>{itemMessage}</p>
          )}
          <button className="button" type="submit" disabled={isAddingItem || !session?.token}>
            {isAddingItem ? "Adding…" : "Add to playlist"}
          </button>
        </form>
      </section>

      <section>
        <h3 style={{ marginBottom: "0.5rem" }}>API reference</h3>
        <p style={{ opacity: 0.7 }}>
          This view is powered by <code>GET /playlists/{"{playlistId}"}</code>. Use the Worker endpoint to mirror this in the player or custom tools.
        </p>
      </section>
    </div>
  );
}

async function fetchPlaylist(id: string, token: string) {
  const response = await fetch(`${API_BASE}/playlists/${id}`, {
    headers: { Authorization: `Bearer ${token}` }
  });
  if (!response.ok) {
    const message = await response.text();
    throw new Error(message || "Failed to fetch playlist");
  }
  return response.json() as Promise<Playlist>;
}

function InfoCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="card" style={{ padding: "1rem" }}>
      <p style={{ opacity: 0.6, marginBottom: "0.4rem" }}>{label}</p>
      <p style={{ fontSize: "1.2rem", fontWeight: 600 }}>{value}</p>
    </div>
  );
}
