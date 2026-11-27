"use client";

import React from "react";
import Link from "next/link";
import { Search, Heart, Calendar, User } from "lucide-react";

interface MobileClientNavProps {
  activeTab: "explore" | "saved" | "bookings" | "account";
}

export default function MobileClientNav({ activeTab }: MobileClientNavProps) {
  const items: Array<{
    key: MobileClientNavProps["activeTab"];
    label: string;
    href: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { key: "explore", label: "Explore", href: "/", icon: Search },
    { key: "saved", label: "Saved", href: "/bookings?tab=saved", icon: Heart },
    {
      key: "bookings",
      label: "Bookings",
      href: "/bookings?tab=bookings",
      icon: Calendar,
    },
    {
      key: "account",
      label: "Account",
      href: "/bookings?tab=account",
      icon: User,
    },
  ];

  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 flex h-[76px] items-center justify-around border-t border-[#dfe5de] bg-white px-2 lg:hidden">
      {items.map((item) => {
        const Icon = item.icon;
        const active = activeTab === item.key;
        return (
          <Link
            key={item.key}
            href={item.href}
            className="flex flex-col items-center justify-center gap-1 px-3 py-1"
          >
            <Icon
              className={`h-5 w-5 ${
                active ? "text-[#194c3b]" : "text-[#6b7871]"
              }`}
            />
            <span
              className={`text-[10px] ${
                active
                  ? "font-semibold text-[#194c3b]"
                  : "font-normal text-[#6b7871]"
              }`}
            >
              {item.label}
            </span>
          </Link>
        );
      })}
    </nav>
  );
}
