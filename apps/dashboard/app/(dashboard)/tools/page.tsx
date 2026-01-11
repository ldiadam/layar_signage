"use client";

import { useState } from "react";
import { API_BASE } from "../../../lib/config";
import { useSession } from "../../../components/SessionProvider";

export default function ToolsPage() {
  const { session, refresh } = useSession();
  const [seedToken, setSeedToken] = useState("");
  const [bootstrapEmail, setBootstrapEmail] = useState("");
  const [bootstrapPassword, setBootstrapPassword] = useState("");
  const [bootstrapMessage, setBootstrapMessage] = useState<string | null>(null);
  const [isBootstrapping, setBootstrapping] = useState(false);

  const handleBootstrap = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBootstrapping(true);
    setBootstrapMessage(null);

    try {
      const response = await fetch(`${API_BASE}/auth/bootstrap`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${seedToken}`
        },
        body: JSON.stringify({ email: bootstrapEmail, password: bootstrapPassword })
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data?.message ?? "Bootstrap failed");
      }

      const data = await response.json();
      setBootstrapMessage(`Bootstrap succeeded. Admin user ${data.email} created.`);
    } catch (error) {
      setBootstrapMessage(error instanceof Error ? error.message : "Unexpected error");
    } finally {
      setBootstrapping(false);
    }
  };

  return (
    <div style={{ display: "grid", gap: "1.5rem" }}>
      <section className="card" style={{ display: "grid", gap: "1rem" }}>
        <div>
          <h2 style={{ margin: 0 }}>Session</h2>
          <p style={{ opacity: 0.7 }}>Inspect your current authentication context.</p>
        </div>
        <div style={{ display: "grid", gap: "0.5rem" }}>
          <p style={{ margin: 0 }}>User ID: <code>{session?.user.id}</code></p>
          <p style={{ margin: 0 }}>Email: {session?.user.email}</p>
          <p style={{ margin: 0 }}>Role: {session?.user.role}</p>
          <button className="button" type="button" onClick={refresh} style={{ width: "fit-content" }}>
            Refresh session
          </button>
        </div>
      </section>

      <section className="card" style={{ display: "grid", gap: "1rem" }}>
        <div>
          <h2 style={{ margin: 0 }}>Bootstrap admin</h2>
          <p style={{ opacity: 0.7 }}>
            One-time helper for <code>POST /auth/bootstrap</code>. Supply the Admin Seed Token from Wrangler secrets to create the first admin.
          </p>
        </div>
        <form onSubmit={handleBootstrap} style={{ display: "grid", gap: "0.75rem" }}>
          <label>
            <span style={{ display: "block", marginBottom: "0.3rem" }}>Admin seed token</span>
            <input className="input" required value={seedToken} onChange={(event) => setSeedToken(event.target.value)} placeholder="Paste secret from Wrangler" />
          </label>
          <label>
            <span style={{ display: "block", marginBottom: "0.3rem" }}>Admin email</span>
            <input className="input" type="email" required value={bootstrapEmail} onChange={(event) => setBootstrapEmail(event.target.value)} />
          </label>
          <label>
            <span style={{ display: "block", marginBottom: "0.3rem" }}>Admin password</span>
            <input className="input" type="password" required value={bootstrapPassword} onChange={(event) => setBootstrapPassword(event.target.value)} />
          </label>
          {bootstrapMessage && <p style={{ color: bootstrapMessage.includes("succeeded") ? "#34d399" : "#f87171" }}>{bootstrapMessage}</p>}
          <button className="button" type="submit" disabled={isBootstrapping}>
            {isBootstrapping ? "Bootstrapping…" : "Run bootstrap"}
          </button>
        </form>
      </section>
    </div>
  );
}
