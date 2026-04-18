"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

import { SiteHeader } from "@/components/common/SiteHeader";
import { ApiError, apiRequest } from "@/lib/client/api";

type RegisterResponse = {
  message: string;
  data: {
    id: string;
    email: string;
    role: string;
  };
};

export default function RegisterPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");

    try {
      await apiRequest<RegisterResponse>("/api/auth/register", {
        method: "POST",
        json: {
          fullName,
          email,
          phone,
          password,
        },
      });

      router.push("/workspace");
      router.refresh();
    } catch (cause) {
      const message = cause instanceof ApiError ? cause.message : "Unable to register now.";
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
          <p className="eyebrow">Customer Onboarding</p>
          <h1 className="font-heading card-title">Create Account</h1>
          <p className="card-copy">
            Registration creates your user profile and starts a backend session so you can request tours,
            submit offers, and manage communication.
          </p>
        </div>

        <form className="section-card" onSubmit={onSubmit}>
          <label className="field">
            <span>Full Name</span>
            <input
              className="control"
              type="text"
              required
              minLength={2}
              value={fullName}
              onChange={(event) => setFullName(event.target.value)}
              placeholder="Ariana Blake"
            />
          </label>

          <label className="field">
            <span>Email</span>
            <input
              className="control"
              type="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@domain.com"
            />
          </label>

          <label className="field">
            <span>Phone</span>
            <input
              className="control"
              type="text"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              placeholder="+1 555 1000"
            />
          </label>

          <label className="field">
            <span>Password</span>
            <input
              className="control"
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Minimum 8 characters"
            />
          </label>

          {error ? <p className="notice notice-error">{error}</p> : null}

          <button className="btn-primary" type="submit" disabled={busy}>
            {busy ? "Creating account..." : "Create Account"}
          </button>

          <p className="muted">
            Already have an account? <Link href="/auth/login">Sign in</Link>.
          </p>
        </form>
      </section>
    </main>
  );
}
