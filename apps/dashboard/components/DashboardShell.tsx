"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { SessionProvider, useSession } from "./SessionProvider";

function ShellContent({ children }: { children: ReactNode }) {
  const { session, status, logout } = useSession();
  const pathname = usePathname();

  if (status === "loading") {
    return (
      <div className="card">
        <p>Checking session…</p>
      </div>
    );
  }

  if (status === "unauthenticated") {
    if (typeof window !== "undefined") {
      window.location.href = "/login";
    }
    return (
      <div className="card">
        <p>Redirecting to sign in…</p>
      </div>
    );
  }

  const navLinks = [
    { href: "/dashboard", label: "Overview" },
    { href: "/media", label: "Media" },
    { href: "/playlists", label: "Playlists" },
    { href: "/devices", label: "Devices" },
    { href: "/tools", label: "Tools" }
  ];

  return (
    <div style={{ display: "grid", gap: "1.5rem" }}>
      <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div>
          <h1 style={{ fontSize: "1.75rem", margin: 0 }}>Layar dashboard</h1>
          <p style={{ opacity: 0.7, margin: 0 }}>Signed in as {session?.user.email}</p>
        </div>
        <button className="button" type="button" onClick={logout} style={{ padding: "0.5rem 1rem" }}>
          Log out
        </button>
      </header>

      <nav
        style={{
          display: "flex",
          gap: "0.75rem",
          flexWrap: "wrap"
        }}
      >
        {navLinks.map((link) => {
          const isActive = pathname === link.href;
          return (
            <Link
              key={link.href}
              href={link.href}
              style={{
                padding: "0.6rem 1rem",
                borderRadius: "9999px",
                border: "1px solid rgba(148, 163, 184, 0.2)",
                background: isActive ? "rgba(59, 130, 246, 0.25)" : "rgba(15, 23, 42, 0.7)",
                color: isActive ? "#bfdbfe" : "inherit",
                fontWeight: 500
              }}
            >
              {link.label}
            </Link>
          );
        })}
      </nav>

      {children}
    </div>
  );
}

export function DashboardShell({ children }: { children: ReactNode }) {
  return (
    <SessionProvider>
      <ShellContent>{children}</ShellContent>
    </SessionProvider>
  );
}
