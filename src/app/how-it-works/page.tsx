import Link from "next/link";
import ClientNavbar from "@/components/ClientNavbar";
import MobileClientNav from "@/components/MobileClientNav";
import { ShieldCheck, FileCheck2, MapPin, Smartphone } from "lucide-react";

const STEPS = [
  {
    step: "01",
    title: "Pick your ride across 8 Indian hubs",
    body: "Filter by Cars, Royal Enfield motorcycles, Tempo Travellers, Tata Ace mini-trucks, or Volvo coaches with transparent ₹/day rates.",
    icon: MapPin,
  },
  {
    step: "02",
    title: "Instant Driving Licence KYC",
    body: "Enter your Indian DL number at checkout. No physical deposit paperwork or foreign passport hassles.",
    icon: FileCheck2,
  },
  {
    step: "03",
    title: "Pay seamlessly with UPI or Card",
    body: "Use GPay, PhonePe, Paytm, RuPay, NetBanking, or Corporate GST billing with instant e-invoice generation.",
    icon: Smartphone,
  },
  {
    step: "04",
    title: "FASTag active & 24/7 Pan-India RSA",
    body: "Every four-wheeler ships with an active FASTag, Zero-Dep insurance, and 24/7 toll-free roadside support.",
    icon: ShieldCheck,
  },
];

export default function HowItWorksPage() {
  return (
    <div className="min-h-screen bg-[#f6f8f6] pb-24 lg:pb-14">
      <ClientNavbar />
      <main className="mx-auto max-w-[1200px] px-5 pt-8 lg:px-10">
        <div className="rounded-[20px] bg-[#194c3b] p-8 text-white lg:p-12">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#d8f36a]">
            BUILT FOR INDIAN ROADS
          </p>
          <h1 className="mt-2 text-[32px] font-semibold leading-tight lg:text-[42px]">
            From booking to highway in under 3 minutes.
          </h1>
          <p className="mt-3 max-w-2xl text-[15px] text-[#dae8dd]">
            Whether you need an EV for Bengaluru traffic, a Himalayan 450 for a
            Ladakh run, or a Force Urbania for a family wedding, Roam keeps every
            step digital and transparent.
          </p>
          <Link
            href="/"
            className="mt-6 inline-flex h-[42px] items-center rounded-[9px] bg-[#d8f36a] px-5 text-[14px] font-semibold text-[#192e27]"
          >
            Browse Indian fleet →
          </Link>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2">
          {STEPS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                className="rounded-[14px] border border-[#dfe5de] bg-white p-6"
              >
                <div className="flex items-center justify-between">
                  <span className="rounded-[6px] bg-[#e4eedc] px-2.5 py-1 text-[12px] font-semibold text-[#194c3b]">
                    Step {item.step}
                  </span>
                  <Icon className="h-5 w-5 text-[#194c3b]" />
                </div>
                <h2 className="mt-4 text-[19px] font-semibold text-[#192e27]">
                  {item.title}
                </h2>
                <p className="mt-2 text-[13px] leading-relaxed text-[#6b7871]">
                  {item.body}
                </p>
              </div>
            );
          })}
        </div>
      </main>
      <MobileClientNav activeTab="explore" />
    </div>
  );
}
