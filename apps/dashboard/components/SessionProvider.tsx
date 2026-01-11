"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { API_BASE } from "../lib/config";

interface SessionUser {
  id: string;
  email: string;
  role: string;
}

interface SessionValue {
  token: string;
  user: SessionUser;
}

interface SessionContextValue {
  session: SessionValue | null;
  status: "loading" | "ready" | "unauthenticated";
  login: (nextSession: SessionValue) => void;
  logout: () => void;
  refresh: () => Promise<void>;
}

const SessionContext = createContext<SessionContextValue | undefined>(undefined);

function readStoredSession(): SessionValue | null {
  if (typeof window === "undefined") {
    return null;
  }
  const raw = window.localStorage.getItem("layar-session");
  if (!raw) {
    return null;
  }
  try {
    const parsed = JSON.parse(raw) as SessionValue;
    if (parsed?.token && parsed?.user?.id) {
      return parsed;
    }
    return null;
  } catch (error) {
    console.warn("Failed to parse stored session", error);
    return null;
  }
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<SessionValue | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "unauthenticated">("loading");

  const logout = useCallback(() => {
    setSession(null);
    setStatus("unauthenticated");
    if (typeof window !== "undefined") {
      window.localStorage.removeItem("layar-session");
      window.location.href = "/login";
    }
  }, []);

  const login = useCallback((nextSession: SessionValue) => {
    setSession(nextSession);
    setStatus("ready");
    if (typeof window !== "undefined") {
      window.localStorage.setItem("layar-session", JSON.stringify(nextSession));
    }
  }, []);

  const refresh = useCallback(async () => {
    const current = readStoredSession();
    if (!current?.token) {
      setStatus("unauthenticated");
      setSession(null);
      if (typeof window !== "undefined") {
        window.location.href = "/login";
      }
      return;
    }

    try {
      const response = await fetch(`${API_BASE}/auth/me`, {
        headers: { Authorization: `Bearer ${current.token}` }
      });

      if (!response.ok) {
        logout();
        return;
      }

      const data = (await response.json()) as { user: SessionUser };
      const nextSession: SessionValue = { token: current.token, user: data.user };
      setSession(nextSession);
      setStatus("ready");
      window.localStorage.setItem("layar-session", JSON.stringify(nextSession));
    } catch (error) {
      console.error("Failed to refresh session", error);
      logout();
    }
  }, [logout]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const value = useMemo<SessionContextValue>(
    () => ({ session, status, login, logout, refresh }),
    [session, status, login, logout, refresh]
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession() {
  const ctx = useContext(SessionContext);
  if (!ctx) {
    throw new Error("useSession must be used within SessionProvider");
  }
  return ctx;
}
