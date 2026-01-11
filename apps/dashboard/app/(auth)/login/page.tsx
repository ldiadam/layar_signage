"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { API_BASE } from "../../../lib/config";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    const existing = window.localStorage.getItem("layar-session");
    if (existing) {
      router.replace("/dashboard");
    }
  }, [router]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch(`${API_BASE}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password })
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data?.message ?? "Invalid credentials");
      }

      const data = (await response.json()) as { token: string; user: { id: string; email: string; role: string } };
      window.localStorage.setItem("layar-session", JSON.stringify({ token: data.token, user: data.user }));
      router.replace("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unexpected error");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="card" style={{ maxWidth: "420px", margin: "10vh auto", display: "grid", gap: "1.5rem" }}>
      <div>
        <h1 style={{ marginBottom: "0.5rem" }}>Welcome back</h1>
        <p style={{ opacity: 0.7 }}>Sign in with your admin credentials to manage signage.</p>
      </div>
      <form onSubmit={handleSubmit} style={{ display: "grid", gap: "1rem" }}>
        <label>
          <span style={{ display: "block", marginBottom: "0.3rem" }}>Email</span>
          <input className="input" type="email" required value={email} onChange={(event) => setEmail(event.target.value)} />
        </label>
        <label>
          <span style={{ display: "block", marginBottom: "0.3rem" }}>Password</span>
          <input
            className="input"
            type="password"
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </label>
        {error && <p style={{ color: "#f87171" }}>{error}</p>}
        <button className="button" type="submit" disabled={isLoading}>
          {isLoading ? "Signing in…" : "Sign in"}
        </button>
      </form>
      <p style={{ opacity: 0.6, fontSize: "0.85rem" }}>
        First time? Run the bootstrap tool in Dashboard → Tools once you have your admin seed token.
      </p>
    </div>
  );
}
