"use client";

import React, { useState } from "react";
import Link from "next/link";
import ClientNavbar from "@/components/ClientNavbar";
import MobileClientNav from "@/components/MobileClientNav";
import { Building2, CheckCircle2, Truck, Users } from "lucide-react";

export default function BusinessPage() {
  const [company, setCompany] = useState("");
  const [gstin, setGstin] = useState("");
  const [city, setCity] = useState("Bengaluru, KA");
  const [submitted, setSubmitted] = useState(false);

  return (
    <div className="min-h-screen bg-[#f6f8f6] pb-24 lg:pb-14">
      <ClientNavbar />
      <main className="mx-auto max-w-[1200px] px-5 pt-8 lg:px-10">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-7">
            <span className="inline-block rounded bg-[#e4eedc] px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-[#194c3b]">
              Roam Corporate &amp; Logistics · India
            </span>
            <h1 className="text-[32px] font-semibold leading-tight text-[#192e27] lg:text-[40px]">
              Fleet mobility for Indian enterprises, offsites &amp; cargo.
            </h1>
            <p className="text-[15px] leading-relaxed text-[#6b7871]">
              Consolidate employee commute sedans, Tata Ace city logistics, Force
              Urbania team shuttles, and Volvo conference coaches under one GST-compliant
              dashboard.
            </p>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              {[
                {
                  icon: Building2,
                  title: "100% GST Input Credit",
                  desc: "Automated monthly SAC-coded GST invoices.",
                },
                {
                  icon: Truck,
                  title: "Commercial LCVs",
                  desc: "Tata Ace & Dost+ with verified drivers or self-drive.",
                },
                {
                  icon: Users,
                  title: "Dedicated Account Hub",
                  desc: "Priority fleet allocation across 8 Indian metros.",
                },
              ].map((card) => {
                const Icon = card.icon;
                return (
                  <div
                    key={card.title}
                    className="rounded-[12px] border border-[#dfe5de] bg-white p-4"
                  >
                    <Icon className="h-5 w-5 text-[#194c3b]" />
                    <h3 className="mt-2.5 text-[14px] font-semibold text-[#192e27]">
                      {card.title}
                    </h3>
                    <p className="mt-1 text-[12px] text-[#6b7871]">{card.desc}</p>
                  </div>
                );
              })}
            </div>

            <Link
              href="/admin"
              className="inline-flex h-[42px] items-center rounded-[9px] bg-[#f0f3ee] px-5 text-[13px] font-semibold text-[#194c3b] hover:bg-[#e4eedc]"
            >
              Preview Live Fleet Admin Console →
            </Link>
          </div>

          <div className="rounded-[16px] border border-[#dfe5de] bg-white p-6 lg:col-span-5">
            {submitted ? (
              <div className="py-10 text-center">
                <CheckCircle2 className="mx-auto h-10 w-10 text-[#194c3b]" />
                <h2 className="mt-3 text-[20px] font-semibold text-[#192e27]">
                  Corporate desk notified
                </h2>
                <p className="mt-1 text-[13px] text-[#6b7871]">
                  Our {city} fleet manager will reach out within 2 business hours
                  with custom corporate tariffs.
                </p>
              </div>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setSubmitted(true);
                }}
                className="space-y-4"
              >
                <h2 className="text-[20px] font-semibold text-[#192e27]">
                  Request Corporate GST Account
                </h2>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-[#6b7871]">
                    Company name
                  </label>
                  <input
                    type="text"
                    required
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    placeholder="e.g. PeakFin Tech Pvt. Ltd."
                    className="w-full rounded-[9px] border border-[#dfe5de] px-3 py-2.5 text-[13px] outline-none focus:border-[#194c3b]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-[#6b7871]">
                    GSTIN (Optional)
                  </label>
                  <input
                    type="text"
                    value={gstin}
                    onChange={(e) => setGstin(e.target.value)}
                    placeholder="29AABCU9603R1ZM"
                    className="w-full rounded-[9px] border border-[#dfe5de] px-3 py-2.5 text-[13px] outline-none focus:border-[#194c3b]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-[#6b7871]">
                    Primary Hub City
                  </label>
                  <select
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full rounded-[9px] border border-[#dfe5de] bg-white px-3 py-2.5 text-[13px] outline-none focus:border-[#194c3b]"
                  >
                    <option>Bengaluru, KA</option>
                    <option>Mumbai, MH</option>
                    <option>Delhi NCR</option>
                    <option>Pune, MH</option>
                    <option>Hyderabad, TS</option>
                    <option>Chennai, TN</option>
                  </select>
                </div>
                <button
                  type="submit"
                  className="h-[44px] w-full rounded-[9px] bg-[#194c3b] text-[14px] font-semibold text-white hover:bg-[#133b2e]"
                >
                  Get corporate rate card
                </button>
              </form>
            )}
          </div>
        </div>
      </main>
      <MobileClientNav activeTab="explore" />
    </div>
  );
}
