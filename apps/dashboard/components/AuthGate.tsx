"use client";

import { useEffect, useState, type ReactNode } from "react";

export function AuthGate({ children }: { children: ReactNode }) {
  const [isReady, setReady] = useState(false);

  useEffect(() => {
    const sessionRaw = window.localStorage.getItem("layar-session");
    if (!sessionRaw) {
      window.location.href = "/login";
      return;
    }
    setReady(true);
  }, []);

  if (!isReady) {
    return (
      <div className="card">
        <p>Checking session…</p>
      </div>
    );
  }

  return <>{children}</>;
}
