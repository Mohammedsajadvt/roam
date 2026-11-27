"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Calendar, Heart, User, MapPin, FileText, CheckCircle2, XCircle } from "lucide-react";
import ClientNavbar from "@/components/ClientNavbar";
import MobileClientNav from "@/components/MobileClientNav";
import VehicleBookingModal from "@/components/VehicleBookingModal";
import AuthModal from "@/components/AuthModal";
import { useRoamStore } from "@/lib/roam-store";
import { formatFullDate, formatINR, todayISO, addDaysISO } from "@/lib/format";
import { Booking, Vehicle } from "@/lib/types";

type ClientTab = "bookings" | "saved" | "account";

function BookingsWorkspace() {
  const searchParams = useSearchParams();
  const initialParam = searchParams.get("tab");
  const resolvedInitial: ClientTab =
    initialParam === "saved" || initialParam === "account"
      ? initialParam
      : "bookings";

  const [tab, setTab] = useState<ClientTab>(resolvedInitial);
  const {
    bookings,
    vehicles,
    savedVehicleIds,
    user,
    toggleSavedVehicle,
    updateBookingStatus,
    logout,
  } = useRoamStore();

  const [authOpen, setAuthOpen] = useState(false);

  const [invoiceBooking, setInvoiceBooking] = useState<Booking | null>(null);
  const [bookingVehicle, setBookingVehicle] = useState<Vehicle | null>(null);
  const [defaultRange, setDefaultRange] = useState<[string, string]>([
    "2026-11-28",
    "2026-11-30",
  ]);

  useEffect(() => {
    queueMicrotask(() => {
      const t = todayISO();
      setDefaultRange([addDaysISO(t, 1), addDaysISO(t, 3)]);
    });
  }, []);

  const savedVehicles = useMemo(
    () => vehicles.filter((v) => savedVehicleIds.includes(v.id)),
    [vehicles, savedVehicleIds]
  );

  const statusStyles: Record<string, string> = {
    Active: "bg-[#e4eedc] text-[#194c3b]",
    Confirmed: "bg-[#e7efeb] text-[#194c3b]",
    Pending: "bg-[#fff1dc] text-[#91601c]",
    Completed: "bg-[#f0f3ee] text-[#192e27]",
    Cancelled: "bg-red-50 text-red-700",
  };

  return (
    <div className="min-h-screen bg-[#f6f8f6] pb-24 lg:pb-14">
      <ClientNavbar />

      <main className="mx-auto max-w-[1200px] px-5 pt-7 lg:px-10">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-[26px] font-semibold text-[#192e27]">
              Your Roam Hub
            </h1>
            <p className="mt-1 text-[13px] text-[#6b7871]">
              Manage active Indian trips, GST invoices, saved rides, and DL KYC.
            </p>
          </div>

          <div className="flex gap-2 rounded-[10px] border border-[#dfe5de] bg-white p-1">
            {(
              [
                { id: "bookings", label: "My bookings", count: bookings.length, icon: Calendar },
                { id: "saved", label: "Saved", count: savedVehicles.length, icon: Heart },
                { id: "account", label: "Account & KYC", icon: User },
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`inline-flex items-center gap-1.5 rounded-[8px] px-3.5 py-2 text-[13px] font-semibold transition ${
                    active
                      ? "bg-[#194c3b] text-white"
                      : "text-[#6b7871] hover:text-[#192e27]"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                  {"count" in item && (
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                        active ? "bg-[#32604c] text-[#d8f36a]" : "bg-[#f0f3ee] text-[#192e27]"
                      }`}
                    >
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* BOOKINGS TAB */}
        {tab === "bookings" && (
          <div className="mt-6 space-y-4">
            {bookings.length === 0 ? (
              <div className="rounded-[12px] border border-[#dfe5de] bg-white p-10 text-center">
                <p className="text-[16px] font-semibold text-[#192e27]">
                  No trips booked yet
                </p>
                <Link
                  href="/"
                  className="mt-4 inline-flex h-[42px] items-center rounded-[9px] bg-[#194c3b] px-5 text-[13px] font-semibold text-white"
                >
                  Explore Indian fleet
                </Link>
              </div>
            ) : (
              bookings.map((bk) => (
                <div
                  key={bk.id}
                  className="flex flex-col justify-between gap-4 rounded-[12px] border border-[#dfe5de] bg-white p-5 sm:flex-row sm:items-center"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="text-[12px] font-semibold text-[#194c3b]">
                        {bk.code}
                      </span>
                      <span
                        className={`rounded-[5px] px-2.5 py-0.5 text-[11px] font-medium ${
                          statusStyles[bk.status] || "bg-[#f0f3ee]"
                        }`}
                      >
                        {bk.status}
                      </span>
                      <span className="text-[11px] text-[#6b7871]">
                        {bk.paymentMethod} · {bk.paymentStatus}
                      </span>
                    </div>

                    <h3 className="text-[17px] font-semibold text-[#192e27]">
                      {bk.vehicleName}
                    </h3>

                    <div className="flex flex-wrap items-center gap-4 text-[12px] text-[#6b7871]">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-[#194c3b]" />
                        {bk.city}
                      </span>
                      <span>
                        {formatFullDate(bk.pickupDate)} ({bk.pickupTime}) →{" "}
                        {formatFullDate(bk.returnDate)} ({bk.returnTime}) ·{" "}
                        {bk.days} days
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 sm:flex-col sm:items-end">
                    <div className="text-left sm:text-right">
                      <p className="text-[20px] font-semibold text-[#192e27]">
                        {formatINR(bk.totalAmount)}
                      </p>
                      <p className="text-[11px] text-[#6b7871]">
                        Incl. {formatINR(bk.gstAmount)} GST
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setInvoiceBooking(bk)}
                        className="inline-flex h-[34px] items-center gap-1.5 rounded-[8px] bg-[#f0f3ee] px-3 text-[12px] font-semibold text-[#194c3b] hover:bg-[#e4eedc]"
                      >
                        <FileText className="h-3.5 w-3.5" />
                        GST Invoice
                      </button>
                      {(bk.status === "Pending" || bk.status === "Confirmed") && (
                        <button
                          type="button"
                          onClick={() => updateBookingStatus(bk.id, "Cancelled")}
                          className="inline-flex h-[34px] items-center gap-1 rounded-[8px] border border-[#dfe5de] bg-white px-3 text-[12px] font-semibold text-red-700 hover:bg-red-50"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          Cancel
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* SAVED TAB */}
        {tab === "saved" && (
          <div className="mt-6">
            {savedVehicles.length === 0 ? (
              <div className="rounded-[12px] border border-[#dfe5de] bg-white p-10 text-center">
                <p className="text-[16px] font-semibold text-[#192e27]">
                  No saved rides yet
                </p>
                <p className="mt-1 text-[13px] text-[#6b7871]">
                  Tap the heart icon on any vehicle in Explore to save it here.
                </p>
                <Link
                  href="/"
                  className="mt-4 inline-flex h-[42px] items-center rounded-[9px] bg-[#194c3b] px-5 text-[13px] font-semibold text-white"
                >
                  Browse vehicles
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {savedVehicles.map((v) => (
                  <div
                    key={v.id}
                    className="overflow-hidden rounded-[12px] border border-[#dfe5de] bg-white"
                  >
                    <div className="relative h-[140px]">
                      <img
                        src={v.image}
                        alt={v.name}
                        className="h-full w-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => toggleSavedVehicle(v.id)}
                        className="absolute right-3 top-3 flex h-7 w-7 items-center justify-center rounded-full bg-white"
                      >
                        <Heart className="h-4 w-4 fill-[#194c3b] text-[#194c3b]" />
                      </button>
                    </div>
                    <div className="p-4">
                      <p className="text-[11px] text-[#6b7871]">
                        {v.subType} · {v.city}
                      </p>
                      <h3 className="mt-1 text-[17px] font-semibold text-[#192e27]">
                        {v.name}
                      </h3>
                      <div className="mt-3 flex items-center justify-between border-t border-[#dfe5de] pt-3">
                        <span className="text-[18px] font-semibold text-[#192e27]">
                          {formatINR(v.pricePerDay)}
                          <span className="text-[11px] font-normal text-[#6b7871]">
                            {" "}
                            / day
                          </span>
                        </span>
                        <button
                          type="button"
                          onClick={() => setBookingVehicle(v)}
                          className="rounded-[9px] bg-[#194c3b] px-4 py-1.5 text-[12px] font-semibold text-white"
                        >
                          Book now
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ACCOUNT & KYC TAB */}
        {tab === "account" && (
          <div className="mt-6 rounded-[12px] border border-[#dfe5de] bg-white p-6">
            {user ? (
              <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-start">
                <div className="space-y-3">
                  <div className="flex items-center gap-2.5">
                    <h2 className="text-[20px] font-semibold text-[#192e27]">
                      {user.name}
                    </h2>
                    <span className="inline-flex items-center gap-1 rounded bg-[#e4eedc] px-2 py-0.5 text-[11px] font-semibold text-[#194c3b]">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      DL KYC Verified
                    </span>
                  </div>
                  <div className="grid grid-cols-1 gap-3 text-[13px] sm:grid-cols-2">
                    <div>
                      <p className="text-[11px] text-[#6b7871]">Email</p>
                      <p className="font-medium text-[#192e27]">{user.email}</p>
                    </div>
                    <div>
                      <p className="text-[11px] text-[#6b7871]">Mobile</p>
                      <p className="font-medium text-[#192e27]">{user.phone}</p>
                    </div>
                    <div>
                      <p className="text-[11px] text-[#6b7871]">Driving Licence</p>
                      <p className="font-medium text-[#192e27]">
                        {user.dlNumber}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-[#6b7871]">Home Hub</p>
                      <p className="font-medium text-[#192e27]">{user.city}</p>
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => logout()}
                  className="rounded-[9px] border border-[#dfe5de] px-4 py-2 text-[13px] font-semibold text-[#192e27] hover:bg-[#f6f8f6]"
                >
                  Sign out
                </button>
              </div>
            ) : (
              <div className="text-center">
                <h3 className="text-[18px] font-semibold text-[#192e27]">
                  Sign in to view your Indian KYC profile
                </h3>
                <p className="mt-1 text-[13px] text-[#6b7871]">
                  Sign in or create a Roam account to manage your Driving Licence
                  KYC and bookings.
                </p>
                <button
                  type="button"
                  onClick={() => setAuthOpen(true)}
                  className="mt-4 inline-flex h-[42px] items-center rounded-[9px] bg-[#194c3b] px-6 text-[13px] font-semibold text-white"
                >
                  Sign in
                </button>
              </div>
            )}
          </div>
        )}
      </main>

      {/* GST Invoice Modal */}
      {invoiceBooking && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#192e27]/45 p-4">
          <div className="w-full max-w-[460px] rounded-[16px] border border-[#dfe5de] bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-[22px] font-bold text-[#194c3b]">roam</p>
                <p className="text-[11px] text-[#6b7871]">
                  Roam Mobility India Pvt. Ltd. · GSTIN: 29AABCR4821K1Z5
                </p>
              </div>
              <span className="rounded bg-[#e4eedc] px-2 py-0.5 text-[11px] font-semibold text-[#194c3b]">
                {invoiceBooking.code}
              </span>
            </div>

            <div className="mt-5 space-y-2 border-y border-[#dfe5de] py-4 text-[13px]">
              <div className="flex justify-between">
                <span className="text-[#6b7871]">Billed to</span>
                <span className="font-medium text-[#192e27]">
                  {invoiceBooking.customerName}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#6b7871]">Vehicle</span>
                <span className="font-medium text-[#192e27]">
                  {invoiceBooking.vehicleName}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#6b7871]">Hub City</span>
                <span className="font-medium text-[#192e27]">
                  {invoiceBooking.city}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#6b7871]">
                  Rental ({invoiceBooking.days} days)
                </span>
                <span>{formatINR(invoiceBooking.baseAmount)}</span>
              </div>
              {invoiceBooking.addonsAmount > 0 && (
                <div className="flex justify-between">
                  <span className="text-[#6b7871]">Doorstep delivery</span>
                  <span>{formatINR(invoiceBooking.addonsAmount)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-[#6b7871]">IGST / CGST+SGST</span>
                <span>{formatINR(invoiceBooking.gstAmount)}</span>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between">
              <span className="text-[14px] font-semibold text-[#192e27]">
                Invoice Total
              </span>
              <span className="text-[20px] font-semibold text-[#194c3b]">
                {formatINR(invoiceBooking.totalAmount)}
              </span>
            </div>

            <div className="mt-5 flex gap-2.5">
              <button
                type="button"
                onClick={() => window.print()}
                className="flex-1 rounded-[9px] bg-[#194c3b] py-2.5 text-[13px] font-semibold text-white"
              >
                Print / Save PDF
              </button>
              <button
                type="button"
                onClick={() => setInvoiceBooking(null)}
                className="flex-1 rounded-[9px] border border-[#dfe5de] py-2.5 text-[13px] font-semibold text-[#192e27]"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      <VehicleBookingModal
        key={bookingVehicle?.id || "closed"}
        vehicle={bookingVehicle}
        pickupDate={defaultRange[0]}
        pickupTime="10:00"
        returnDate={defaultRange[1]}
        returnTime="10:00"
        onClose={() => setBookingVehicle(null)}
      />

      <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} />

      <MobileClientNav activeTab={tab} />
    </div>
  );
}

export default function BookingsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#f6f8f6] text-[14px] text-[#6b7871]">
          Loading your Roam bookings...
        </div>
      }
    >
      <BookingsWorkspace />
    </Suspense>
  );
}
