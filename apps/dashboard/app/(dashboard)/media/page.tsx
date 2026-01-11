"use client";

import { useMemo, useState } from "react";
import type { MediaAsset } from "shared";
import { useDashboardData } from "../../../hooks/useDashboardData";

const kindFilters: Array<{ label: string; value: MediaAsset["kind"] | "all" }> = [
  { label: "All", value: "all" },
  { label: "Images", value: "image" },
  { label: "Videos", value: "video" }
];

export default function MediaLibraryPage() {
  const { data, error, isLoading, mutate } = useDashboardData();
  const [filter, setFilter] = useState<MediaAsset["kind"] | "all">("all");

  if (error) {
    return (
      <div className="card">
        <h2 style={{ marginBottom: "0.5rem" }}>Unable to load media</h2>
        <p style={{ opacity: 0.7 }}>{error.message}</p>
      </div>
    );
  }

  if (isLoading || !data) {
    return (
      <div className="card">
        <p>Loading media library…</p>
      </div>
    );
  }

  const filtered = useMemo(() => {
    if (filter === "all") {
      return data.media;
    }
    return data.media.filter((asset) => asset.kind === filter);
  }, [data.media, filter]);

  return (
    <div className="card" style={{ display: "grid", gap: "1.5rem" }}>
      <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div>
          <h2 style={{ margin: 0 }}>Media library</h2>
          <p style={{ opacity: 0.7 }}>Recent uploads stored in Cloudflare R2.</p>
        </div>
        <button className="button" type="button" onClick={() => mutate()}>
          Refresh
        </button>
      </header>

      <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
        {kindFilters.map((option) => (
          <button
            key={option.value}
            className="button"
            type="button"
            onClick={() => setFilter(option.value)}
            style={{
              padding: "0.4rem 1rem",
              background: filter === option.value ? "rgba(59, 130, 246, 0.35)" : "rgba(15, 23, 42, 0.8)",
              color: "inherit"
            }}
          >
            {option.label}
          </button>
        ))}
      </div>

      <table className="table">
        <thead>
          <tr>
            <th>File</th>
            <th>Type</th>
            <th>Size</th>
            <th>R2 key</th>
            <th>Uploaded</th>
          </tr>
        </thead>
        <tbody>
          {filtered.map((asset) => (
            <tr key={asset.id}>
              <td>{asset.filename}</td>
              <td>{asset.kind}</td>
              <td>{(asset.sizeBytes / 1024 / 1024).toFixed(1)} MB</td>
              <td>
                <code>{asset.r2Key}</code>
              </td>
              <td>{new Date(asset.createdAt).toLocaleString()}</td>
            </tr>
          ))}
          {filtered.length === 0 && (
            <tr>
              <td colSpan={5} style={{ opacity: 0.7, textAlign: "center" }}>
                No media found. Upload assets from the overview tab.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
