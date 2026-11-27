"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X, LogOut, ShieldCheck, User } from "lucide-react";
import { useRoamStore } from "@/lib/roam-store";
import AuthModal from "./AuthModal";

export default function ClientNavbar() {
  const pathname = usePathname();
  const { user, bookings, logout } = useRoamStore();
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState<"signin" | "signup">("signin");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const activeBookingsCount = bookings.filter(
    (b) => b.status === "Active" || b.status === "Confirmed" || b.status === "Pending"
  ).length;

  const navLinks = [
    { href: "/", label: "Find a vehicle" },
    { href: "/how-it-works", label: "How it works" },
    { href: "/business", label: "For business" },
  ];

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-[#dfe5de]/60 bg-white">
        <div className="mx-auto flex h-[80px] max-w-[1440px] items-center justify-between px-5 lg:h-[88px] lg:px-16">
          <div className="flex items-center gap-12 xl:gap-20">
            <Link
              href="/"
              className="text-[28px] font-bold leading-none tracking-tight text-[#194c3b] lg:text-[32px]"
            >
              roam
            </Link>

            <nav className="hidden items-center gap-10 lg:flex">
              {navLinks.map((item) => {
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`text-[14px] transition-colors ${
                      active
                        ? "font-semibold text-[#194c3b]"
                        : "font-normal text-[#192e27] hover:text-[#194c3b]"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* Desktop right controls */}
          <div className="hidden items-center gap-4 lg:flex">
            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 rounded-[8px] border border-[#dfe5de] bg-[#f6f8f6] px-3 py-1.5 text-[12px] font-semibold text-[#194c3b] transition hover:bg-[#e9eee5]"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              Admin Console
            </Link>

            <Link
              href="/bookings"
              className={`inline-flex items-center gap-1.5 px-2 text-[14px] transition-colors ${
                pathname === "/bookings"
                  ? "font-semibold text-[#194c3b]"
                  : "font-normal text-[#192e27] hover:text-[#194c3b]"
              }`}
            >
              My bookings
              {activeBookingsCount > 0 && (
                <span className="rounded-full bg-[#e4eedc] px-1.5 py-0.5 text-[11px] font-semibold text-[#194c3b]">
                  {activeBookingsCount}
                </span>
              )}
            </Link>

            {user ? (
              <div className="flex items-center gap-2">
                <Link
                  href="/bookings?tab=account"
                  className="inline-flex h-[44px] items-center gap-2 rounded-[9px] bg-[#f0f3ee] px-3.5 text-[13px] font-semibold text-[#194c3b]"
                >
                  <User className="h-4 w-4" />
                  {user.name.split(" ")[0]}
                </Link>
                <button
                  type="button"
                  onClick={() => logout()}
                  title="Sign out"
                  className="inline-flex h-[44px] w-[44px] items-center justify-center rounded-[9px] border border-[#dfe5de] bg-white text-[#6b7871] hover:bg-[#f6f8f6] hover:text-[#192e27]"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode("signin");
                    setAuthOpen(true);
                  }}
                  className="inline-flex h-[44px] w-[90px] items-center justify-center rounded-[9px] bg-white text-[14px] font-semibold text-[#194c3b] transition hover:bg-[#f6f8f6]"
                >
                  Sign in
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode("signup");
                    setAuthOpen(true);
                  }}
                  className="inline-flex h-[44px] w-[110px] items-center justify-center rounded-[9px] bg-[#194c3b] text-[14px] font-semibold text-white transition hover:bg-[#133b2e]"
                >
                  Get started
                </button>
              </>
            )}
          </div>

          {/* Mobile right controls matching Figma */}
          <div className="flex items-center gap-4 lg:hidden">
            {user ? (
              <Link
                href="/bookings?tab=account"
                className="text-[13px] font-semibold text-[#194c3b]"
              >
                {user.name.split(" ")[0]}
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setAuthMode("signin");
                  setAuthOpen(true);
                }}
                className="text-[13px] font-semibold text-[#194c3b]"
              >
                Sign in
              </button>
            )}
            <button
              type="button"
              aria-label="Open menu"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="rounded-lg p-1 text-[#192e27] hover:bg-[#f0f3ee]"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="border-t border-[#dfe5de] bg-white px-5 py-4 lg:hidden">
            <div className="flex flex-col gap-3">
              {navLinks.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`rounded-[8px] px-3 py-2 text-[14px] ${
                    pathname === item.href
                      ? "bg-[#f0f3ee] font-semibold text-[#194c3b]"
                      : "text-[#192e27]"
                  }`}
                >
                  {item.label}
                </Link>
              ))}
              <Link
                href="/bookings"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center justify-between rounded-[8px] px-3 py-2 text-[14px] text-[#192e27]"
              >
                <span>My bookings</span>
                <span className="rounded-full bg-[#e4eedc] px-2 py-0.5 text-[11px] font-semibold text-[#194c3b]">
                  {activeBookingsCount}
                </span>
              </Link>
              <Link
                href="/admin"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2 rounded-[8px] bg-[#194c3b] px-3 py-2.5 text-[14px] font-semibold text-white"
              >
                <ShieldCheck className="h-4 w-4 text-[#d8f36a]" />
                Switch to Admin Console
              </Link>
            </div>
          </div>
        )}
      </header>

      <AuthModal
        open={authOpen}
        initialMode={authMode}
        onClose={() => setAuthOpen(false)}
      />
    </>
  );
}
