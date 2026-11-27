"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ShieldCheck, Lock, Mail, LogIn, ArrowLeft } from "lucide-react";
import { useRoamStore } from "@/lib/roam-store";

export default function AdminLoginGate() {
  const {
    firebaseConnected,
    signInAdminWithEmail,
    signInAdminWithGoogle,
    signInDemo,
  } = useRoamStore();

  const [email, setEmail] = useState("admin@roam.in");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (firebaseConnected) {
        await signInAdminWithEmail(email.trim(), password);
      } else {
        const expectedPass =
          process.env.NEXT_PUBLIC_ADMIN_PASSCODE || "roam2026";
        if (
          email.trim().toLowerCase() !== "admin@roam.in" ||
          password !== expectedPass
        ) {
          throw new Error(
            `Invalid admin credentials. Use admin@roam.in / ${expectedPass}.`
          );
        }
        signInDemo("admin", { email: email.trim() });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Admin login failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#f6f8f6] px-4 py-10">
      <div className="w-full max-w-[440px] overflow-hidden rounded-[18px] border border-[#dfe5de] bg-white shadow-sm">
        <div className="bg-[#194c3b] px-7 py-6 text-white">
          <div className="flex items-center gap-2.5">
            <span className="text-[28px] font-bold leading-none">roam</span>
            <span className="rounded-[4px] bg-[#32604c] px-2 py-0.5 text-[10px] font-semibold tracking-wider text-[#d8f36a]">
              ADMIN
            </span>
          </div>

          <h1 className="mt-4 text-[22px] font-semibold">
            Fleet Operations Sign In
          </h1>
          <p className="mt-1 text-[12px] text-[#cbdfcd]">
            Authorized Indian hub managers only.
          </p>
        </div>

        <div className="p-7">
          {error && (
            <div className="mb-4 rounded-[9px] border border-red-200 bg-red-50 px-3.5 py-2.5 text-[12px] text-red-700">
              {error}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="mb-1 block text-[11px] font-medium text-[#6b7871]">
                Admin Email
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-2.5 h-4 w-4 text-[#6b7871]" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@roam.in"
                  className="w-full rounded-[9px] border border-[#dfe5de] py-2.5 pl-9 pr-3 text-[13px] text-[#192e27] outline-none focus:border-[#194c3b]"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-medium text-[#6b7871]">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-2.5 h-4 w-4 text-[#6b7871]" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter admin password"
                  className="w-full rounded-[9px] border border-[#dfe5de] py-2.5 pl-9 pr-3 text-[13px] text-[#192e27] outline-none focus:border-[#194c3b]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="flex h-[44px] w-full items-center justify-center gap-2 rounded-[9px] bg-[#194c3b] text-[14px] font-semibold text-white transition hover:bg-[#133b2e] disabled:opacity-60"
            >
              <ShieldCheck className="h-4 w-4 text-[#d8f36a]" />
              {loading ? "Authenticating..." : "Sign in to Admin Console"}
            </button>
          </form>

          {firebaseConnected && (
            <button
              type="button"
              onClick={async () => {
                setError(null);
                try {
                  await signInAdminWithGoogle();
                } catch (err) {
                  setError(
                    err instanceof Error
                      ? err.message
                      : "Google Admin sign-in failed"
                  );
                }
              }}
              className="mt-3 flex h-[42px] w-full items-center justify-center gap-2 rounded-[9px] border border-[#dfe5de] bg-white text-[13px] font-semibold text-[#192e27] hover:bg-[#f6f8f6]"
            >
              <LogIn className="h-4 w-4 text-[#194c3b]" />
              Continue with Google
            </button>
          )}

          <div className="mt-5 text-center">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#6b7871] hover:text-[#194c3b]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Return to Client Storefront
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
