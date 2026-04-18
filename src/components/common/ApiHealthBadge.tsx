"use client";

import { useEffect, useState } from "react";

type HealthState = "loading" | "healthy" | "unavailable";

export function ApiHealthBadge() {
  const [status, setStatus] = useState<HealthState>("loading");
  const [details, setDetails] = useState<string>("Checking backend...");

  useEffect(() => {
    let active = true;

    async function run() {
      try {
        const response = await fetch("/api/health", {
          method: "GET",
          cache: "no-store",
        });

        if (!active) {
          return;
        }

        if (!response.ok) {
          setStatus("unavailable");
          setDetails("API health endpoint returned an error.");
          return;
        }

        const payload = (await response.json()) as {
          status?: string;
          data?: { dbStatus?: string; environment?: string };
        };

        const dbStatus = payload.data?.dbStatus || "unknown";
        const env = payload.data?.environment || "unknown";

        setStatus(payload.status === "ok" ? "healthy" : "unavailable");
        setDetails(`DB ${dbStatus.toUpperCase()} · ${env}`);
      } catch {
        if (!active) {
          return;
        }

        setStatus("unavailable");
        setDetails("Cannot reach backend from frontend.");
      }
    }

    run();

    return () => {
      active = false;
    };
  }, []);

  return (
    <div className={`health-badge health-${status}`} role="status" aria-live="polite">
      <span className="health-dot" />
      <span>{details}</span>
    </div>
  );
}
