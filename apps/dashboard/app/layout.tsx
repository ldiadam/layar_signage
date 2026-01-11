import type { ReactNode } from "react";
import "./globals.css";

export const runtime = 'edge';

export const metadata = {
  title: "Layar Dashboard",
  description: "Digital signage management dashboard built on Cloudflare."
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-950 text-slate-100">
        <div className="mx-auto min-h-screen w-full max-w-5xl px-4 py-8">
          {children}
        </div>
      </body>
    </html>
  );
}
