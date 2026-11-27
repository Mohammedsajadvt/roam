"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  X,
  CheckCircle2,
  Shield,
  Fuel,
  Users,
  Settings2,
  MapPin,
  CreditCard,
  Smartphone,
  Building2,
  Landmark,
} from "lucide-react";
import { PaymentMethod, Vehicle } from "@/lib/types";
import { diffDays, formatINR } from "@/lib/format";
import { useRoamStore } from "@/lib/roam-store";

interface VehicleBookingModalProps {
  vehicle: Vehicle | null;
  pickupDate: string;
  pickupTime: string;
  returnDate: string;
  returnTime: string;
  onClose: () => void;
}

export default function VehicleBookingModal({
  vehicle,
  pickupDate: initPickupDate,
  pickupTime: initPickupTime,
  returnDate: initReturnDate,
  returnTime: initReturnTime,
  onClose,
}: VehicleBookingModalProps) {
  const { user, settings, createBooking } = useRoamStore();

  const [pickupDate, setPickupDate] = useState(initPickupDate);
  const [pickupTime, setPickupTime] = useState(initPickupTime);
  const [returnDate, setReturnDate] = useState(initReturnDate);
  const [returnTime, setReturnTime] = useState(initReturnTime);
  const [customerName, setCustomerName] = useState(user?.name || "");
  const [customerPhone, setCustomerPhone] = useState(user?.phone || "");
  const [customerEmail, setCustomerEmail] = useState(user?.email || "");
  const [dlNumber, setDlNumber] = useState(user?.dlNumber || "");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("UPI");
  const [doorstepDelivery, setDoorstepDelivery] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [confirmedCode, setConfirmedCode] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!vehicle) return null;

  const days = diffDays(pickupDate, returnDate);
  const baseAmount = vehicle.pricePerDay * days;
  const addonsAmount = doorstepDelivery ? settings.doorstepFee : 0;
  const gstAmount = Math.round(
    ((baseAmount + addonsAmount) * settings.gstPercent) / 100
  );
  const totalAmount = baseAmount + addonsAmount + gstAmount;

  async function handleBook(e: React.FormEvent) {
    e.preventDefault();
    if (!vehicle) return;
    setError(null);
    setSubmitting(true);
    try {
      const created = await createBooking({
        vehicleId: vehicle.id,
        customerName,
        customerPhone,
        customerEmail,
        dlNumber,
        pickupDate,
        pickupTime,
        returnDate,
        returnTime,
        paymentMethod,
        doorstepDelivery,
      });
      setConfirmedCode(created.code);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not place booking.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#192e27]/50 p-3 sm:p-5 backdrop-blur-[2px]">
      <div className="relative max-h-[92vh] w-full max-w-[820px] overflow-y-auto rounded-[16px] border border-[#dfe5de] bg-white shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute right-4 top-4 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white/95 text-[#192e27] shadow hover:bg-[#f0f3ee]"
        >
          <X className="h-5 w-5" />
        </button>

        {confirmedCode ? (
          <div className="p-8 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#e4eedc] text-[#194c3b]">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <p className="mt-4 text-[12px] font-semibold uppercase tracking-wider text-[#194c3b]">
              Booking {vehicle.instantBooking ? "Confirmed" : "Requested"}
            </p>
            <h3 className="mt-1 text-[26px] font-semibold text-[#192e27]">
              {confirmedCode} · {vehicle.name}
            </h3>
            <p className="mx-auto mt-2 max-w-md text-[13px] text-[#6b7871]">
              Your trip in <strong>{vehicle.city}</strong> is synced live with
              Roam Fleet Operations. Carry your original Driving Licence (
              {dlNumber}) at pick-up.
            </p>

            <div className="mx-auto mt-6 max-w-sm rounded-[12px] border border-[#dfe5de] bg-[#f6f8f6] p-4 text-left text-[13px]">
              <div className="flex justify-between py-1">
                <span className="text-[#6b7871]">Rental period</span>
                <span className="font-medium text-[#192e27]">
                  {pickupDate} → {returnDate} ({days}d)
                </span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-[#6b7871]">Payment mode</span>
                <span className="font-medium text-[#192e27]">
                  {paymentMethod}
                </span>
              </div>
              <div className="mt-1 flex justify-between border-t border-[#dfe5de] pt-2">
                <span className="font-semibold text-[#192e27]">Total paid</span>
                <span className="font-semibold text-[#194c3b]">
                  {formatINR(totalAmount)}
                </span>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/bookings"
                onClick={onClose}
                className="inline-flex h-[42px] items-center justify-center rounded-[9px] bg-[#194c3b] px-6 text-[13px] font-semibold text-white hover:bg-[#133b2e]"
              >
                View in My bookings
              </Link>
              <button
                type="button"
                onClick={onClose}
                className="inline-flex h-[42px] items-center justify-center rounded-[9px] border border-[#dfe5de] bg-white px-5 text-[13px] font-semibold text-[#192e27] hover:bg-[#f6f8f6]"
              >
                Continue browsing
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-12">
            {/* Left summary column */}
            <div className="border-b border-[#dfe5de] bg-[#f6f8f6] p-5 md:col-span-5 md:border-b-0 md:border-r">
              <div className="relative h-[170px] overflow-hidden rounded-[12px] border border-[#dfe5de] bg-white">
                <img
                  src={vehicle.image}
                  alt={vehicle.name}
                  className="h-full w-full object-cover"
                />
                <span className="absolute left-2.5 top-2.5 rounded-[5px] bg-white px-2.5 py-1 text-[10px] font-semibold text-[#194c3b]">
                  {vehicle.badge}
                </span>
              </div>

              <div className="mt-4">
                <p className="text-[11px] font-medium text-[#6b7871]">
                  {vehicle.subType} · {vehicle.fuel} ·{" "}
                  {vehicle.registrationNumber}
                </p>
                <div className="mt-1 flex items-center justify-between">
                  <h3 className="text-[19px] font-semibold text-[#192e27]">
                    {vehicle.name}
                  </h3>
                  <span className="text-[12px] font-semibold text-[#194c3b]">
                    ★ {vehicle.rating.toFixed(1)}
                  </span>
                </div>
                <p className="mt-2 text-[12px] leading-relaxed text-[#6b7871]">
                  {vehicle.description}
                </p>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-2 text-[12px]">
                <div className="flex items-center gap-2 rounded-[8px] border border-[#dfe5de] bg-white px-2.5 py-2">
                  <Users className="h-3.5 w-3.5 text-[#194c3b]" />
                  <span>{vehicle.seats} seats</span>
                </div>
                <div className="flex items-center gap-2 rounded-[8px] border border-[#dfe5de] bg-white px-2.5 py-2">
                  <Settings2 className="h-3.5 w-3.5 text-[#194c3b]" />
                  <span>{vehicle.transmission}</span>
                </div>
                <div className="flex items-center gap-2 rounded-[8px] border border-[#dfe5de] bg-white px-2.5 py-2">
                  <Fuel className="h-3.5 w-3.5 text-[#194c3b]" />
                  <span>{vehicle.kmLimitPerDay} km/day</span>
                </div>
                <div className="flex items-center gap-2 rounded-[8px] border border-[#dfe5de] bg-white px-2.5 py-2">
                  <MapPin className="h-3.5 w-3.5 text-[#194c3b]" />
                  <span className="truncate">{vehicle.city}</span>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap gap-1.5">
                {vehicle.fastagIncluded && (
                  <span className="rounded bg-[#e4eedc] px-2 py-0.5 text-[10px] font-semibold text-[#194c3b]">
                    FASTag Active
                  </span>
                )}
                <span className="rounded bg-[#e4eedc] px-2 py-0.5 text-[10px] font-semibold text-[#194c3b]">
                  Zero-Dep Insurance
                </span>
                {vehicle.freeCancellation && (
                  <span className="rounded bg-[#e7efeb] px-2 py-0.5 text-[10px] font-semibold text-[#194c3b]">
                    Free Cancellation
                  </span>
                )}
              </div>

              {/* Price summary */}
              <div className="mt-5 rounded-[12px] border border-[#dfe5de] bg-white p-3.5 text-[12px]">
                <div className="flex justify-between py-1 text-[#6b7871]">
                  <span>
                    {formatINR(vehicle.pricePerDay)} × {days}{" "}
                    {days === 1 ? "day" : "days"}
                  </span>
                  <span className="font-medium text-[#192e27]">
                    {formatINR(baseAmount)}
                  </span>
                </div>
                {doorstepDelivery && (
                  <div className="flex justify-between py-1 text-[#6b7871]">
                    <span>Doorstep hub delivery</span>
                    <span className="font-medium text-[#192e27]">
                      {formatINR(addonsAmount)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between py-1 text-[#6b7871]">
                  <span>GST ({settings.gstPercent}%)</span>
                  <span className="font-medium text-[#192e27]">
                    {formatINR(gstAmount)}
                  </span>
                </div>
                <div className="mt-2 flex items-center justify-between border-t border-[#dfe5de] pt-2">
                  <span className="text-[13px] font-semibold text-[#192e27]">
                    Total payable
                  </span>
                  <span className="text-[18px] font-semibold text-[#194c3b]">
                    {formatINR(totalAmount)}
                  </span>
                </div>
              </div>
            </div>

            {/* Right booking form */}
            <form onSubmit={handleBook} className="p-5 sm:p-6 md:col-span-7">
              <h4 className="text-[18px] font-semibold text-[#192e27]">
                Complete your Indian reservation
              </h4>
              <p className="mt-0.5 text-[12px] text-[#6b7871]">
                Instant digital KYC &amp; UPI / GST invoice ready
              </p>

              {error && (
                <div className="mt-3 rounded-[8px] border border-red-200 bg-red-50 px-3 py-2 text-[12px] text-red-700">
                  {error}
                </div>
              )}

              <div className="mt-4 grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-[#6b7871]">
                    Pick-up date
                  </label>
                  <input
                    type="date"
                    required
                    value={pickupDate}
                    onChange={(e) => setPickupDate(e.target.value)}
                    className="w-full rounded-[9px] border border-[#dfe5de] px-3 py-2 text-[13px] text-[#192e27] outline-none focus:border-[#194c3b]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-[#6b7871]">
                    Pick-up time
                  </label>
                  <input
                    type="time"
                    required
                    value={pickupTime}
                    onChange={(e) => setPickupTime(e.target.value)}
                    className="w-full rounded-[9px] border border-[#dfe5de] px-3 py-2 text-[13px] text-[#192e27] outline-none focus:border-[#194c3b]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-[#6b7871]">
                    Return date
                  </label>
                  <input
                    type="date"
                    required
                    min={pickupDate}
                    value={returnDate}
                    onChange={(e) => setReturnDate(e.target.value)}
                    className="w-full rounded-[9px] border border-[#dfe5de] px-3 py-2 text-[13px] text-[#192e27] outline-none focus:border-[#194c3b]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-[#6b7871]">
                    Return time
                  </label>
                  <input
                    type="time"
                    required
                    value={returnTime}
                    onChange={(e) => setReturnTime(e.target.value)}
                    className="w-full rounded-[9px] border border-[#dfe5de] px-3 py-2 text-[13px] text-[#192e27] outline-none focus:border-[#194c3b]"
                  />
                </div>
              </div>

              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-[#6b7871]">
                    Driver full name
                  </label>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Enter full name"
                    className="w-full rounded-[9px] border border-[#dfe5de] px-3 py-2 text-[13px] text-[#192e27] outline-none focus:border-[#194c3b]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-[#6b7871]">
                    Mobile number (+91)
                  </label>
                  <input
                    type="tel"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="Enter mobile number"
                    className="w-full rounded-[9px] border border-[#dfe5de] px-3 py-2 text-[13px] text-[#192e27] outline-none focus:border-[#194c3b]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-[#6b7871]">
                    Email for e-invoice
                  </label>
                  <input
                    type="email"
                    required
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    placeholder="Enter email address"
                    className="w-full rounded-[9px] border border-[#dfe5de] px-3 py-2 text-[13px] text-[#192e27] outline-none focus:border-[#194c3b]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-[#6b7871]">
                    Indian Driving Licence (DL)
                  </label>
                  <input
                    type="text"
                    required
                    value={dlNumber}
                    onChange={(e) => setDlNumber(e.target.value)}
                    placeholder="Enter DL number"
                    className="w-full rounded-[9px] border border-[#dfe5de] px-3 py-2 text-[13px] text-[#192e27] outline-none focus:border-[#194c3b]"
                  />
                </div>
              </div>

              <label className="mt-3 flex cursor-pointer items-center justify-between rounded-[10px] border border-[#dfe5de] bg-[#f6f8f6] px-3.5 py-2.5">
                <div>
                  <p className="text-[13px] font-medium text-[#192e27]">
                    Doorstep delivery within {vehicle.city}
                  </p>
                  <p className="text-[11px] text-[#6b7871]">
                    Delivered to your home, office, or airport arrival gate
                  </p>
                </div>
                <div className="flex items-center gap-2.5">
                  <span className="text-[12px] font-semibold text-[#194c3b]">
                    +{formatINR(settings.doorstepFee)}
                  </span>
                  <input
                    type="checkbox"
                    checked={doorstepDelivery}
                    onChange={(e) => setDoorstepDelivery(e.target.checked)}
                    className="h-4 w-4 accent-[#194c3b]"
                  />
                </div>
              </label>

              <div className="mt-4">
                <label className="mb-2 block text-[11px] font-medium text-[#6b7871]">
                  Indian payment method
                </label>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {(
                    [
                      { id: "UPI", label: "UPI / GPay", icon: Smartphone },
                      { id: "Card", label: "RuPay / Card", icon: CreditCard },
                      {
                        id: "NetBanking",
                        label: "NetBanking",
                        icon: Landmark,
                      },
                      {
                        id: "Corporate GST",
                        label: "Corp GST",
                        icon: Building2,
                      },
                    ] as const
                  ).map((pm) => {
                    const Icon = pm.icon;
                    const active = paymentMethod === pm.id;
                    return (
                      <button
                        key={pm.id}
                        type="button"
                        onClick={() => setPaymentMethod(pm.id)}
                        className={`flex flex-col items-center gap-1 rounded-[9px] border px-2 py-2.5 text-[11px] font-semibold transition ${
                          active
                            ? "border-[#194c3b] bg-[#e9eee5] text-[#194c3b]"
                            : "border-[#dfe5de] bg-white text-[#6b7871] hover:border-[#194c3b]/40"
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                        <span>{pm.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between gap-3 border-t border-[#dfe5de] pt-4">
                <div className="flex items-center gap-1.5 text-[11px] text-[#6b7871]">
                  <Shield className="h-4 w-4 text-[#194c3b]" />
                  <span>Zero-dep cover &amp; 24/7 RSA included</span>
                </div>
                <button
                  type="submit"
                  disabled={submitting || vehicle.status === "maintenance"}
                  className="inline-flex h-[44px] items-center justify-center rounded-[9px] bg-[#194c3b] px-6 text-[13px] font-semibold text-white transition hover:bg-[#133b2e] disabled:opacity-60"
                >
                  {submitting
                    ? "Confirming..."
                    : vehicle.status === "maintenance"
                    ? "In Service"
                    : `Confirm · ${formatINR(totalAmount)}`}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
