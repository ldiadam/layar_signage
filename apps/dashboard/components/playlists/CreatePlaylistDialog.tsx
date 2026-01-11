"use client";

import { useState } from "react";
import type { MediaAsset } from "shared";
import { API_BASE } from "../../lib/config";
import { useSession } from "../SessionProvider";

interface PlaylistItemDraft {
  mediaId: string;
  durationSeconds: number;
}

interface Props {
  media: MediaAsset[];
  onClose: () => void;
  onCreated?: () => void;
}

export function CreatePlaylistDialog({ media, onClose, onCreated }: Props) {
  const { session } = useSession();
  const [name, setName] = useState("");
  const [items, setItems] = useState<PlaylistItemDraft[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const token = session?.token;

  const updateItem = (index: number, patch: Partial<PlaylistItemDraft>) => {
    setItems((current) => {
      const next = [...current];
      next[index] = { ...next[index], ...patch };
      return next;
    });
  };

  const removeItem = (index: number) => {
    setItems((current) => current.filter((_, idx) => idx !== index));
  };

  const addItem = () => {
    setItems((current) => [...current, { mediaId: media[0]?.id ?? "", durationSeconds: 10 }]);
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSaving(true);
    setError(null);

    try {
      if (!token) {
        throw new Error("Session expired");
      }

      const bodyItems = items
        .filter((item) => item.mediaId)
        .map((item, index) => ({ mediaId: item.mediaId, durationSeconds: Number(item.durationSeconds) || 10, position: index }));

      const response = await fetch(`${API_BASE}/playlists`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          name,
          items: bodyItems.map(({ mediaId, durationSeconds }) => ({ mediaId, durationSeconds }))
        })
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data?.message ?? "Failed to create playlist");
      }

      onClose();
      onCreated?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unexpected error");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="card" style={{ position: "fixed", inset: 0, backdropFilter: "blur(12px)", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <div style={{ width: "min(520px, 90vw)", maxHeight: "80vh", overflowY: "auto" }}>
        <h2 style={{ marginBottom: "1rem" }}>Create playlist</h2>
        <form onSubmit={handleSubmit} style={{ display: "grid", gap: "1rem" }}>
          <label>
            <span style={{ display: "block", marginBottom: "0.3rem" }}>Name</span>
            <input className="input" required value={name} onChange={(event) => setName(event.target.value)} placeholder="Lobby screens" />
          </label>

          <div style={{ display: "grid", gap: "0.75rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontWeight: 600 }}>Playlist items</span>
              <button className="button" type="button" onClick={addItem} disabled={media.length === 0} style={{ padding: "0.35rem 0.9rem" }}>
                Add item
              </button>
            </div>

            {items.length === 0 && <p style={{ opacity: 0.7 }}>Select “Add item” to include media assets.</p>}

            {items.map((item, index) => (
              <div
                key={index}
                style={{
                  display: "grid",
                  gap: "0.75rem",
                  padding: "0.75rem",
                  borderRadius: "0.75rem",
                  border: "1px solid rgba(71, 85, 105, 0.6)",
                  background: "rgba(15, 23, 42, 0.6)"
                }}
              >
                <label>
                  <span style={{ display: "block", marginBottom: "0.3rem" }}>Media</span>
                  <select
                    className="input"
                    value={item.mediaId}
                    onChange={(event) => updateItem(index, { mediaId: event.target.value })}
                  >
                    <option value="">Select media</option>
                    {media.map((asset) => (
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
                    value={item.durationSeconds}
                    onChange={(event) => updateItem(index, { durationSeconds: Number(event.target.value) })}
                  />
                </label>

                <div style={{ display: "flex", justifyContent: "flex-end" }}>
                  <button
                    type="button"
                    className="button"
                    onClick={() => removeItem(index)}
                    style={{ background: "rgba(248, 113, 113, 0.12)", color: "#fecaca" }}
                  >
                    Remove item
                  </button>
                </div>
              </div>
            ))}
          </div>

          {error && <p style={{ color: "#f87171" }}>{error}</p>}

          <div style={{ display: "flex", gap: "0.75rem", justifyContent: "flex-end" }}>
            <button
              className="button"
              type="button"
              onClick={onClose}
              style={{ background: "rgba(148, 163, 184, 0.12)", color: "#f8fafc" }}
            >
              Cancel
            </button>
            <button className="button" type="submit" disabled={isSaving || !token}>
              {isSaving ? "Saving…" : "Create playlist"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
