"use client";

import React, { useState } from "react";
import { X, ShieldCheck, LogIn, Mail } from "lucide-react";
import { useRoamStore } from "@/lib/roam-store";

interface AuthModalProps {
  open: boolean;
  initialMode?: "signin" | "signup";
  onClose: () => void;
}

export default function AuthModal({
  open,
  initialMode = "signin",
  onClose,
}: AuthModalProps) {
  const {
    firebaseConnected,
    signInDemo,
    signInWithEmail,
    signUpWithEmail,
    signInWithGoogle,
  } = useRoamStore();

  const [mode, setMode] = useState<"signin" | "signup">(initialMode);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("+91 ");
  const [dlNumber, setDlNumber] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  if (!open) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (firebaseConnected) {
        if (mode === "signin") {
          await signInWithEmail(email, password);
        } else {
          await signUpWithEmail(name, email, password, phone, dlNumber);
        }
      } else {
        signInDemo("client", {
          name: name || email.split("@")[0] || "Aarav Sharma",
          email: email || "aarav.sharma@roam.in",
          phone: phone.trim().length > 4 ? phone : "+91 98450 22194",
          dlNumber: dlNumber || "KA03 20210048291",
        });
      }
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#192e27]/45 p-4 backdrop-blur-[2px]">
      <div className="relative w-full max-w-[430px] rounded-[16px] border border-[#dfe5de] bg-white p-6 shadow-xl">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close modal"
          className="absolute right-4 top-4 rounded-lg p-1.5 text-[#6b7871] hover:bg-[#f0f3ee] hover:text-[#192e27]"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="mb-5">
          <div className="flex items-center gap-2">
            <span className="text-[26px] font-bold tracking-tight text-[#194c3b]">
              roam
            </span>
            <span className="rounded bg-[#e4eedc] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#194c3b]">
              India
            </span>
          </div>
          <h2 className="mt-2 text-[20px] font-semibold text-[#192e27]">
            {mode === "signin" ? "Welcome back" : "Create your Roam account"}
          </h2>
          <p className="mt-1 text-[13px] text-[#6b7871]">
            Instant Indian rental access with DL &amp; UPI checkout
          </p>
        </div>

        {error && (
          <div className="mb-4 rounded-[9px] border border-red-200 bg-red-50 px-3 py-2 text-[12px] text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3">
          {mode === "signup" && (
            <>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-[#6b7871]">
                  Full name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Aarav Sharma"
                  className="w-full rounded-[9px] border border-[#dfe5de] bg-white px-3 py-2.5 text-[13px] text-[#192e27] outline-none focus:border-[#194c3b]"
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-[#6b7871]">
                    Mobile (+91)
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98450 22194"
                    className="w-full rounded-[9px] border border-[#dfe5de] bg-white px-3 py-2.5 text-[13px] text-[#192e27] outline-none focus:border-[#194c3b]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-[#6b7871]">
                    Driving Licence
                  </label>
                  <input
                    type="text"
                    value={dlNumber}
                    onChange={(e) => setDlNumber(e.target.value)}
                    placeholder="KA03 20210048291"
                    className="w-full rounded-[9px] border border-[#dfe5de] bg-white px-3 py-2.5 text-[13px] text-[#192e27] outline-none focus:border-[#194c3b]"
                  />
                </div>
              </div>
            </>
          )}

          <div>
            <label className="mb-1 block text-[11px] font-medium text-[#6b7871]">
              Email address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@domain.in"
              className="w-full rounded-[9px] border border-[#dfe5de] bg-white px-3 py-2.5 text-[13px] text-[#192e27] outline-none focus:border-[#194c3b]"
            />
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-medium text-[#6b7871]">
              Password
            </label>
            <input
              type="password"
              required={firebaseConnected}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-[9px] border border-[#dfe5de] bg-white px-3 py-2.5 text-[13px] text-[#192e27] outline-none focus:border-[#194c3b]"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="flex h-[42px] w-full items-center justify-center gap-2 rounded-[9px] bg-[#194c3b] text-[13px] font-semibold text-white transition hover:bg-[#133b2e] disabled:opacity-60"
          >
            <Mail className="h-4 w-4" />
            {loading
              ? "Please wait..."
              : mode === "signin"
              ? "Sign in"
              : "Create account"}
          </button>
        </form>

        {firebaseConnected && (
          <button
            type="button"
            onClick={async () => {
              setError(null);
              try {
                await signInWithGoogle();
                onClose();
              } catch (err) {
                setError(
                  err instanceof Error ? err.message : "Google sign-in failed"
                );
              }
            }}
            className="mt-2.5 flex h-[40px] w-full items-center justify-center gap-2 rounded-[9px] border border-[#dfe5de] bg-white text-[13px] font-semibold text-[#192e27] hover:bg-[#f6f8f6]"
          >
            <LogIn className="h-4 w-4 text-[#194c3b]" />
            Continue with Google
          </button>
        )}

        <div className="mt-4 border-t border-[#dfe5de] pt-4">
          <p className="mb-2 text-[11px] font-medium text-[#6b7871]">
            Quick access (Demo profiles)
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                signInDemo("client");
                onClose();
              }}
              className="rounded-[8px] bg-[#f0f3ee] px-3 py-2 text-[12px] font-semibold text-[#194c3b] hover:bg-[#e4eedc]"
            >
              Aarav Sharma (Client)
            </button>
            <button
              type="button"
              onClick={() => {
                signInDemo("admin");
                onClose();
              }}
              className="flex items-center justify-center gap-1 rounded-[8px] bg-[#e9eee5] px-3 py-2 text-[12px] font-semibold text-[#192e27] hover:bg-[#d9e4cf]"
            >
              <ShieldCheck className="h-3.5 w-3.5 text-[#194c3b]" />
              Fleet Admin
            </button>
          </div>
        </div>

        <p className="mt-4 text-center text-[12px] text-[#6b7871]">
          {mode === "signin" ? "New to Roam?" : "Already have an account?"}{" "}
          <button
            type="button"
            onClick={() => setMode(mode === "signin" ? "signup" : "signin")}
            className="font-semibold text-[#194c3b] hover:underline"
          >
            {mode === "signin" ? "Get started" : "Sign in"}
          </button>
        </p>
      </div>
    </div>
  );
}
