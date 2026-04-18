"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

import { SiteHeader } from "@/components/common/SiteHeader";
import { ApiError, apiRequest } from "@/lib/client/api";

type LoginResponse = {
  message: string;
  data: {
    id: string;
    email: string;
    role: string;
  };
};

const demoUsers = [
  { label: "Buyer Demo", email: "buyer.demo@businesscore.dev", password: "DemoPass@123" },
  { label: "Agent Demo", email: "agent.demo@businesscore.dev", password: "DemoPass@123" },
  { label: "Broker Demo", email: "broker.demo@businesscore.dev", password: "DemoPass@123" },
];

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");

    try {
      await apiRequest<LoginResponse>("/api/auth/login", {
        method: "POST",
        json: {
          email,
          password,
        },
      });

      router.push("/workspace");
      router.refresh();
    } catch (cause) {
      const message = cause instanceof ApiError ? cause.message : "Unable to login right now.";
      setError(message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="app-shell">
      <SiteHeader />

      <section className="auth-grid page-enter">
        <div className="section-card">
          <p className="eyebrow">Session Access</p>
          <h1 className="font-heading card-title">Sign In To Workspace</h1>
          <p className="card-copy">
            Login binds your browser to the backend cookie session and unlocks role-specific operations.
          </p>

          <div className="pill-list">
            {demoUsers.map((item) => (
              <button
                key={item.label}
                type="button"
                className="pill-button"
                onClick={() => {
                  setEmail(item.email);
                  setPassword(item.password);
                }}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <form className="section-card" onSubmit={onSubmit}>
          <label className="field">
            <span>Email</span>
            <input
              className="control"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@company.com"
            />
          </label>

          <label className="field">
            <span>Password</span>
            <input
              className="control"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="••••••••"
            />
          </label>

          {error ? <p className="notice notice-error">{error}</p> : null}
          {error === "Invalid email or password." ? (
            <p className="muted small">
              If you are using demo credentials, run <strong>npm run seed:demo</strong> in the web folder first.
            </p>
          ) : null}

          <button className="btn-primary" type="submit" disabled={busy}>
            {busy ? "Signing in..." : "Sign In"}
          </button>

          <p className="muted">
            No account yet? <Link href="/auth/register">Create one now</Link>.
          </p>
        </form>
      </section>
    </main>
  );
}
