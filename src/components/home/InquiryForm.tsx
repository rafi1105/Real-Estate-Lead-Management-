"use client";

import { FormEvent, useMemo, useState } from "react";

type InquiryFormState = {
  fullName: string;
  email: string;
  phone: string;
  interestType: "buy" | "rent" | "sell";
  preferredLocation: string;
  budgetMin: string;
  budgetMax: string;
  notes: string;
};

const INITIAL_FORM: InquiryFormState = {
  fullName: "",
  email: "",
  phone: "",
  interestType: "buy",
  preferredLocation: "",
  budgetMin: "",
  budgetMax: "",
  notes: "",
};

export function InquiryForm() {
  const [form, setForm] = useState<InquiryFormState>(INITIAL_FORM);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState<string>("");
  const [isError, setIsError] = useState(false);

  const canSubmit = useMemo(() => {
    return (
      form.fullName.trim().length >= 2 &&
      form.email.trim().length > 4 &&
      !isSubmitting
    );
  }, [form.email, form.fullName, isSubmitting]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setIsError(false);

    setIsSubmitting(true);

    try {
      const response = await fetch("/api/leads", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...form,
          source: "website",
        }),
      });

      const payload = await response.json();

      if (!response.ok) {
        setIsError(true);
        setMessage(payload.error || "Unable to submit inquiry.");
        return;
      }

      setMessage("Thanks. An agent will contact you shortly.");
      setForm(INITIAL_FORM);
    } catch {
      setIsError(true);
      setMessage("Network issue. Please try again in a moment.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="space-y-2 text-sm text-[color:var(--body)]">
          Full name
          <input
            value={form.fullName}
            onChange={(event) =>
              setForm((current) => ({ ...current, fullName: event.target.value }))
            }
            placeholder="Ariya Thompson"
            className="w-full rounded-xl border border-[color:var(--border)] bg-white px-3 py-2 text-[color:var(--heading)] outline-none ring-[color:var(--ink)]/30 transition focus:ring"
            required
          />
        </label>

        <label className="space-y-2 text-sm text-[color:var(--body)]">
          Email
          <input
            value={form.email}
            onChange={(event) =>
              setForm((current) => ({ ...current, email: event.target.value }))
            }
            placeholder="you@email.com"
            type="email"
            className="w-full rounded-xl border border-[color:var(--border)] bg-white px-3 py-2 text-[color:var(--heading)] outline-none ring-[color:var(--ink)]/30 transition focus:ring"
            required
          />
        </label>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="space-y-2 text-sm text-[color:var(--body)]">
          Phone
          <input
            value={form.phone}
            onChange={(event) =>
              setForm((current) => ({ ...current, phone: event.target.value }))
            }
            placeholder="+1 555 000 0000"
            className="w-full rounded-xl border border-[color:var(--border)] bg-white px-3 py-2 text-[color:var(--heading)] outline-none ring-[color:var(--ink)]/30 transition focus:ring"
          />
        </label>

        <label className="space-y-2 text-sm text-[color:var(--body)]">
          Interest type
          <select
            value={form.interestType}
            onChange={(event) =>
              setForm((current) => ({
                ...current,
                interestType: event.target.value as InquiryFormState["interestType"],
              }))
            }
            className="w-full rounded-xl border border-[color:var(--border)] bg-white px-3 py-2 text-[color:var(--heading)] outline-none ring-[color:var(--ink)]/30 transition focus:ring"
          >
            <option value="buy">Buy</option>
            <option value="rent">Rent</option>
            <option value="sell">Sell</option>
          </select>
        </label>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <label className="space-y-2 text-sm text-[color:var(--body)] sm:col-span-1">
          Preferred location
          <input
            value={form.preferredLocation}
            onChange={(event) =>
              setForm((current) => ({
                ...current,
                preferredLocation: event.target.value,
              }))
            }
            placeholder="Downtown"
            className="w-full rounded-xl border border-[color:var(--border)] bg-white px-3 py-2 text-[color:var(--heading)] outline-none ring-[color:var(--ink)]/30 transition focus:ring"
          />
        </label>

        <label className="space-y-2 text-sm text-[color:var(--body)]">
          Budget min
          <input
            value={form.budgetMin}
            onChange={(event) =>
              setForm((current) => ({ ...current, budgetMin: event.target.value }))
            }
            inputMode="numeric"
            placeholder="250000"
            className="w-full rounded-xl border border-[color:var(--border)] bg-white px-3 py-2 text-[color:var(--heading)] outline-none ring-[color:var(--ink)]/30 transition focus:ring"
          />
        </label>

        <label className="space-y-2 text-sm text-[color:var(--body)]">
          Budget max
          <input
            value={form.budgetMax}
            onChange={(event) =>
              setForm((current) => ({ ...current, budgetMax: event.target.value }))
            }
            inputMode="numeric"
            placeholder="600000"
            className="w-full rounded-xl border border-[color:var(--border)] bg-white px-3 py-2 text-[color:var(--heading)] outline-none ring-[color:var(--ink)]/30 transition focus:ring"
          />
        </label>
      </div>

      <label className="space-y-2 text-sm text-[color:var(--body)]">
        Notes
        <textarea
          value={form.notes}
          onChange={(event) =>
            setForm((current) => ({ ...current, notes: event.target.value }))
          }
          rows={3}
          placeholder="Tell us your timeline or property preferences."
          className="w-full rounded-xl border border-[color:var(--border)] bg-white px-3 py-2 text-[color:var(--heading)] outline-none ring-[color:var(--ink)]/30 transition focus:ring"
        />
      </label>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <button
          type="submit"
          disabled={!canSubmit}
          className="rounded-full bg-[color:var(--clay)] px-5 py-2 text-sm font-semibold text-white transition hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSubmitting ? "Submitting..." : "Request callback"}
        </button>

        {message ? (
          <p
            className={`text-sm ${
              isError ? "text-[color:var(--error)]" : "text-[color:var(--green)]"
            }`}
          >
            {message}
          </p>
        ) : null}
      </div>
    </form>
  );
}
