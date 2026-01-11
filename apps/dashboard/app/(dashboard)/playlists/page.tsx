"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useSession } from "../../../components/SessionProvider";
import { CreatePlaylistDialog } from "../../../components/playlists/CreatePlaylistDialog";
import { useDashboardData } from "../../../hooks/useDashboardData";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? "";

export default function PlaylistsPage() {
  const { session } = useSession();
  const token = session?.token;
  const { data, error, isLoading, mutate } = useDashboardData();
  const [isCreateOpen, setCreateOpen] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState("");
  const [editingActive, setEditingActive] = useState(true);
  const [playlistMessage, setPlaylistMessage] = useState<string | null>(null);
  const [playlistMessageIsError, setPlaylistMessageIsError] = useState(false);
  const [isSavingPlaylist, setSavingPlaylist] = useState(false);
  const [isDeletingId, setDeletingId] = useState<string | null>(null);

  const playlistUsage = useMemo(() => {
    if (!data) {
      return new Map<string, number>();
    }
    const map = new Map<string, number>();
    for (const schedule of data.schedules) {
      map.set(schedule.playlistId, (map.get(schedule.playlistId) ?? 0) + 1);
    }
    return map;
  }, [data]);

  if (error) {
    return (
      <div className="card">
        <h2 style={{ marginBottom: "0.5rem" }}>Unable to load playlists</h2>
        <p style={{ opacity: 0.7 }}>{error.message}</p>
      </div>
    );
  }

  if (isLoading || !data) {
    return (
      <div className="card">
        <p>Loading playlists…</p>
      </div>
    );
  }

  const handleBeginEdit = (playlist: (typeof data.playlists)[number]) => {
    setEditingId(playlist.id);
    setEditingName(playlist.name);
    setEditingActive(playlist.isActive);
    setPlaylistMessage(null);
    setPlaylistMessageIsError(false);
  };

  const handleClearEdit = () => {
    setEditingId(null);
    setEditingName("");
    setEditingActive(true);
    setPlaylistMessage(null);
    setPlaylistMessageIsError(false);
  };

  const handleSavePlaylist = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editingId) {
      return;
    }
    setSavingPlaylist(true);
    setPlaylistMessage(null);
    setPlaylistMessageIsError(false);

    try {
      if (!token) {
        throw new Error("Session expired");
      }

      const response = await fetch(`${API_BASE}/playlists/${editingId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ name: editingName, isActive: editingActive })
      });

      if (!response.ok) {
        const body = await response.json().catch(() => ({}));
        throw new Error(body?.message ?? "Failed to update playlist");
      }

      setPlaylistMessage("Playlist updated");
      setPlaylistMessageIsError(false);
      await mutate();
      handleClearEdit();
    } catch (updateError) {
      setPlaylistMessageIsError(true);
      setPlaylistMessage(updateError instanceof Error ? updateError.message : "Unexpected error");
    } finally {
      setSavingPlaylist(false);
    }
  };

  const handleDeletePlaylist = async (playlistId: string) => {
    if (!window.confirm("Delete this playlist? This cannot be undone.")) {
      return;
    }
    setDeletingId(playlistId);
    setPlaylistMessage(null);
    setPlaylistMessageIsError(false);

    try {
      if (!token) {
        throw new Error("Session expired");
      }

      const response = await fetch(`${API_BASE}/playlists/${playlistId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` }
      });

      if (!response.ok) {
        const body = await response.json().catch(() => ({}));
        throw new Error(body?.message ?? "Failed to delete playlist");
      }

      setPlaylistMessage("Playlist deleted");
      setPlaylistMessageIsError(false);
      await mutate();
      if (editingId === playlistId) {
        handleClearEdit();
      }
    } catch (deleteError) {
      setPlaylistMessageIsError(true);
      setPlaylistMessage(deleteError instanceof Error ? deleteError.message : "Unexpected error");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div style={{ display: "grid", gap: "1.5rem" }}>
      <div className="card" style={{ display: "grid", gap: "1.25rem" }}>
        <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <h2 style={{ margin: 0 }}>Playlists</h2>
            <p style={{ opacity: 0.7 }}>Sequences of media that power your screens.</p>
          </div>
          <button className="button" type="button" onClick={() => setCreateOpen(true)}>
            Create playlist
          </button>
        </header>

        <table className="table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Status</th>
              <th>Items</th>
              <th>Assigned devices</th>
              <th>Updated</th>
              <th style={{ width: "1%" }}></th>
            </tr>
          </thead>
          <tbody>
            {data.playlists.map((playlist) => (
              <tr key={playlist.id}>
                <td>
                  <Link href={`/playlists/${playlist.id}`}>{playlist.name}</Link>
                </td>
                <td>
                  <span className="tag">{playlist.isActive ? "Active" : "Draft"}</span>
                </td>
                <td>{playlist.items.length}</td>
                <td>{playlistUsage.get(playlist.id) ?? 0}</td>
                <td>{new Date(playlist.updatedAt).toLocaleString()}</td>
                <td style={{ display: "flex", gap: "0.5rem", justifyContent: "flex-end" }}>
                  <button
                    type="button"
                    className="button"
                    onClick={() => handleBeginEdit(playlist)}
                    style={{ padding: "0.35rem 0.9rem" }}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    className="button"
                    onClick={() => handleDeletePlaylist(playlist.id)}
                    disabled={isDeletingId === playlist.id}
                    style={{ background: "rgba(248, 113, 113, 0.12)", color: "#fecaca", padding: "0.35rem 0.9rem" }}
                  >
                    {isDeletingId === playlist.id ? "Removing…" : "Delete"}
                  </button>
                </td>
              </tr>
            ))}
            {data.playlists.length === 0 && (
              <tr>
                <td colSpan={6} style={{ opacity: 0.7, textAlign: "center" }}>
                  No playlists yet. Click “Create playlist” to get started.
                </td>
              </tr>
            )}
          </tbody>
        </table>

        {editingId && (
          <form onSubmit={handleSavePlaylist} style={{ display: "grid", gap: "0.75rem" }}>
            <h3 style={{ margin: 0 }}>Edit playlist</h3>
            <label>
              <span style={{ display: "block", marginBottom: "0.3rem" }}>Name</span>
              <input className="input" required value={editingName} onChange={(event) => setEditingName(event.target.value)} />
            </label>
            <label style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <input
                type="checkbox"
                checked={editingActive}
                onChange={(event) => setEditingActive(event.target.checked)}
              />
              <span>Active</span>
            </label>
            {playlistMessage && (
              <p style={{ color: playlistMessageIsError ? "#f87171" : "#34d399" }}>{playlistMessage}</p>
            )}
            <div style={{ display: "flex", gap: "0.5rem" }}>
              <button className="button" type="submit" disabled={isSavingPlaylist || !token}>
                {isSavingPlaylist ? "Saving…" : "Save changes"}
              </button>
              <button
                className="button"
                type="button"
                style={{ background: "rgba(148, 163, 184, 0.12)", color: "#f8fafc" }}
                onClick={handleClearEdit}
              >
                Cancel
              </button>
            </div>
          </form>
        )}
      </div>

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
