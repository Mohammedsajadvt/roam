"use client";

import React, { useEffect, useState } from "react";
import { X } from "lucide-react";
import { useRoamStore } from "@/lib/roam-store";
import { addDaysISO, diffDays, formatINR, todayISO } from "@/lib/format";
import { BookingStatus, PaymentMethod } from "@/lib/types";

interface AdminNewBookingModalProps {
  open: boolean;
  onClose: () => void;
}

export default function AdminNewBookingModal({
  open,
  onClose,
}: AdminNewBookingModalProps) {
  const { vehicles, customers, settings, createBooking } = useRoamStore();

  const availableVehicles = vehicles.filter((v) => v.status !== "maintenance");
  const [vehicleId, setVehicleId] = useState(
    availableVehicles[0]?.id || vehicles[0]?.id || ""
  );
  const [selectedCustomerId, setSelectedCustomerId] = useState(
    customers[0]?.id || "new"
  );
  const [customerName, setCustomerName] = useState(customers[0]?.name || "");
  const [customerPhone, setCustomerPhone] = useState(customers[0]?.phone || "");
  const [customerEmail, setCustomerEmail] = useState(customers[0]?.email || "");
  const [dlNumber, setDlNumber] = useState(customers[0]?.dlNumber || "");
  const [pickupDate, setPickupDate] = useState("2026-11-27");
  const [pickupTime, setPickupTime] = useState("10:00");
  const [returnDate, setReturnDate] = useState("2026-11-30");

  useEffect(() => {
    if (!open) return;
    queueMicrotask(() => {
      const t = todayISO();
      setPickupDate(t);
      setReturnDate(addDaysISO(t, 3));
    });
  }, [open]);
  const [returnTime, setReturnTime] = useState("10:00");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("UPI");
  const [initialStatus, setInitialStatus] = useState<BookingStatus>("Confirmed");
  const [doorstepDelivery, setDoorstepDelivery] = useState(false);
  const [saving, setSaving] = useState(false);

  if (!open) return null;

  const selectedVehicle = vehicles.find((v) => v.id === vehicleId);
  const days = diffDays(pickupDate, returnDate);
  const base = (selectedVehicle?.pricePerDay || 0) * days;
  const delivery = doorstepDelivery ? settings.doorstepFee : 0;
  const gst = Math.round(((base + delivery) * settings.gstPercent) / 100);
  const total = base + delivery + gst;

  function handleCustomerPick(id: string) {
    setSelectedCustomerId(id);
    if (id === "new") {
      setCustomerName("");
      setCustomerPhone("+91 ");
      setCustomerEmail("");
      setDlNumber("");
      return;
    }
    const found = customers.find((c) => c.id === id);
    if (found) {
      setCustomerName(found.name);
      setCustomerPhone(found.phone);
      setCustomerEmail(found.email);
      setDlNumber(found.dlNumber);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!vehicleId) return;
    setSaving(true);
    try {
      await createBooking({
        vehicleId,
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
        initialStatus,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#192e27]/45 p-4 backdrop-blur-[2px]">
      <div className="relative max-h-[90vh] w-full max-w-[560px] overflow-y-auto rounded-[16px] border border-[#dfe5de] bg-white p-6 shadow-xl">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 rounded-lg p-1.5 text-[#6b7871] hover:bg-[#f0f3ee]"
        >
          <X className="h-5 w-5" />
        </button>

        <h3 className="text-[20px] font-semibold text-[#192e27]">
          Create New Booking
        </h3>
        <p className="mt-0.5 text-[12px] text-[#6b7871]">
          Instantly reserves the Indian fleet vehicle and generates a GST record.
        </p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
          <div>
            <label className="mb-1 block text-[11px] font-medium text-[#6b7871]">
              Select Vehicle
            </label>
            <select
              value={vehicleId}
              onChange={(e) => setVehicleId(e.target.value)}
              className="w-full rounded-[9px] border border-[#dfe5de] bg-white px-3 py-2.5 text-[13px] text-[#192e27] outline-none focus:border-[#194c3b]"
            >
              {availableVehicles.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name} · {v.city} · {formatINR(v.pricePerDay)}/day (
                  {v.registrationNumber})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-medium text-[#6b7871]">
              Customer
            </label>
            <select
              value={selectedCustomerId}
              onChange={(e) => handleCustomerPick(e.target.value)}
              className="w-full rounded-[9px] border border-[#dfe5de] bg-white px-3 py-2.5 text-[13px] text-[#192e27] outline-none focus:border-[#194c3b]"
            >
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.phone})
                </option>
              ))}
              <option value="new">+ Walk-in / New Customer</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-[11px] font-medium text-[#6b7871]">
                Customer Name
              </label>
              <input
                type="text"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Enter customer name"
                className="w-full rounded-[9px] border border-[#dfe5de] px-3 py-2 text-[13px] outline-none focus:border-[#194c3b]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-[#6b7871]">
                Mobile (+91)
              </label>
              <input
                type="tel"
                required
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="Enter mobile number"
                className="w-full rounded-[9px] border border-[#dfe5de] px-3 py-2 text-[13px] outline-none focus:border-[#194c3b]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-[#6b7871]">
                Email
              </label>
              <input
                type="email"
                required
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
                placeholder="Enter email address"
                className="w-full rounded-[9px] border border-[#dfe5de] px-3 py-2 text-[13px] outline-none focus:border-[#194c3b]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-[#6b7871]">
                DL Number
              </label>
              <input
                type="text"
                required
                value={dlNumber}
                onChange={(e) => setDlNumber(e.target.value)}
                placeholder="Enter DL number"
                className="w-full rounded-[9px] border border-[#dfe5de] px-3 py-2 text-[13px] outline-none focus:border-[#194c3b]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div>
              <label className="mb-1 block text-[11px] font-medium text-[#6b7871]">
                Pick-up
              </label>
              <input
                type="date"
                value={pickupDate}
                onChange={(e) => setPickupDate(e.target.value)}
                className="w-full rounded-[9px] border border-[#dfe5de] px-2.5 py-2 text-[12px]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-[#6b7871]">
                Time
              </label>
              <input
                type="time"
                value={pickupTime}
                onChange={(e) => setPickupTime(e.target.value)}
                className="w-full rounded-[9px] border border-[#dfe5de] px-2.5 py-2 text-[12px]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-[#6b7871]">
                Return
              </label>
              <input
                type="date"
                min={pickupDate}
                value={returnDate}
                onChange={(e) => setReturnDate(e.target.value)}
                className="w-full rounded-[9px] border border-[#dfe5de] px-2.5 py-2 text-[12px]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-[#6b7871]">
                Time
              </label>
              <input
                type="time"
                value={returnTime}
                onChange={(e) => setReturnTime(e.target.value)}
                className="w-full rounded-[9px] border border-[#dfe5de] px-2.5 py-2 text-[12px]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-[11px] font-medium text-[#6b7871]">
                Payment Method
              </label>
              <select
                value={paymentMethod}
                onChange={(e) =>
                  setPaymentMethod(e.target.value as PaymentMethod)
                }
                className="w-full rounded-[9px] border border-[#dfe5de] bg-white px-3 py-2 text-[13px]"
              >
                <option value="UPI">UPI</option>
                <option value="Card">Card</option>
                <option value="NetBanking">NetBanking</option>
                <option value="Corporate GST">Corporate GST</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-[#6b7871]">
                Booking Status
              </label>
              <select
                value={initialStatus}
                onChange={(e) =>
                  setInitialStatus(e.target.value as BookingStatus)
                }
                className="w-full rounded-[9px] border border-[#dfe5de] bg-white px-3 py-2 text-[13px]"
              >
                <option value="Confirmed">Confirmed</option>
                <option value="Active">Active (Handed over)</option>
                <option value="Pending">Pending</option>
              </select>
            </div>
          </div>

          <label className="flex cursor-pointer items-center justify-between rounded-[9px] bg-[#f6f8f6] px-3.5 py-2.5 text-[12px]">
            <span>Include Doorstep Hub Delivery (+{formatINR(settings.doorstepFee)})</span>
            <input
              type="checkbox"
              checked={doorstepDelivery}
              onChange={(e) => setDoorstepDelivery(e.target.checked)}
              className="h-4 w-4 accent-[#194c3b]"
            />
          </label>

          <div className="flex items-center justify-between rounded-[10px] border border-[#dfe5de] bg-[#f6f8f6] px-4 py-3">
            <div className="text-[12px] text-[#6b7871]">
              {days} day(s) + {settings.gstPercent}% GST
            </div>
            <div className="text-[19px] font-semibold text-[#194c3b]">
              {formatINR(total)}
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="h-[42px] rounded-[9px] border border-[#dfe5de] px-5 text-[13px] font-semibold text-[#192e27]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="h-[42px] rounded-[9px] bg-[#194c3b] px-6 text-[13px] font-semibold text-white hover:bg-[#133b2e]"
            >
              {saving ? "Saving..." : "Create Booking"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
