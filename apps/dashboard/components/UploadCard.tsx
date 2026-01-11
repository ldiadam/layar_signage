"use client";

import { useRef, useState } from "react";
import { API_BASE } from "../lib/config";
import { useSession } from "./SessionProvider";

interface SignedUploadResponse {
  uploadUrl: string;
  assetId: string;
  fields?: Record<string, string> | null;
}

export function UploadCard() {
  const { session } = useSession();
  const token = session?.token;
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isUploading, setUploading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const handleUpload = async () => {
    const file = fileInputRef.current?.files?.[0];
    if (!file) {
      setMessage("Choose a JPG, PNG, or MP4 file");
      return;
    }

    if (!/\.(png|jpg|jpeg|mp4)$/i.test(file.name)) {
      setMessage("Unsupported file type");
      return;
    }

    setUploading(true);
    setMessage(null);

    try {
      if (!token) {
        throw new Error("Session expired");
      }

      const signedResponse = await fetch(`${API_BASE}/uploads/sign`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ filename: file.name, size: file.size, type: file.type })
      });

      if (!signedResponse.ok) {
        throw new Error("Failed to request upload");
      }

      const { uploadUrl, assetId, fields }: SignedUploadResponse = await signedResponse.json();

      if (fields && Object.keys(fields).length > 0) {
        const formData = new FormData();
        for (const [key, value] of Object.entries(fields)) {
          formData.append(key, value);
        }
        formData.append("file", file);

        const uploadResult = await fetch(uploadUrl, {
          method: "POST",
          body: formData
        });

        if (!uploadResult.ok) {
          throw new Error("Upload to storage failed");
        }
      } else {
        const uploadResult = await fetch(uploadUrl, {
          method: "PUT",
          headers: { Authorization: `Bearer ${token}` },
          body: file
        });
        if (!uploadResult.ok) {
          throw new Error("Upload to storage failed");
        }
      }

      await fetch(`${API_BASE}/uploads/${assetId}/complete`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` }
      });

      setMessage("Upload complete!");
      window.location.reload();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unexpected error");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="card" style={{ display: "grid", gap: "0.75rem" }}>
      <div>
        <h2 style={{ margin: 0 }}>Upload media</h2>
        <p style={{ opacity: 0.7, fontSize: "0.9rem" }}>
          JPG, PNG, MP4. Max 50MB. Files are stored in Cloudflare R2.
        </p>
      </div>
      <input ref={fileInputRef} className="input" type="file" accept="image/*,video/mp4" />
      {message && <p style={{ opacity: 0.8 }}>{message}</p>}
      <button className="button" type="button" onClick={handleUpload} disabled={isUploading}>
        {isUploading ? "Uploading…" : "Upload"}
      </button>
    </div>
  );
}
