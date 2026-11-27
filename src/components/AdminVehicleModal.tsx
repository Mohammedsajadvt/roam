"use client";

import React, { useState } from "react";
import { Upload, X, Link as LinkIcon, Loader2 } from "lucide-react";
import { useRoamStore } from "@/lib/roam-store";
import { INDIAN_BRANCHES } from "@/lib/indian-seed";
import { uploadVehicleImage } from "@/lib/firebase";
import {
  FuelType,
  TransmissionType,
  Vehicle,
  VehicleCategory,
  VehicleStatus,
} from "@/lib/types";

interface AdminVehicleModalProps {
  open: boolean;
  editingVehicle: Vehicle | null;
  onClose: () => void;
}

const CATEGORY_IMAGE_MAP: Record<VehicleCategory, string> = {
  Cars: "/images/vehicle-suv.png",
  Motorcycles: "/images/vehicle-motorcycle.png",
  Vans: "/images/vehicle-van.png",
  Trucks: "/images/vehicle-truck.png",
  Buses: "/images/vehicle-bus.png",
};

export default function AdminVehicleModal({
  open,
  editingVehicle,
  onClose,
}: AdminVehicleModalProps) {
  const { branches, addVehicle, updateVehicle } = useRoamStore();
  const branchOptions = branches.length > 0 ? branches : INDIAN_BRANCHES;

  const [name, setName] = useState(editingVehicle?.name || "");
  const [brand, setBrand] = useState(editingVehicle?.brand || "");
  const [category, setCategory] = useState<VehicleCategory>(
    editingVehicle?.category || "Cars"
  );
  const [subType, setSubType] = useState(editingVehicle?.subType || "SUV");
  const [fuel, setFuel] = useState<FuelType>(editingVehicle?.fuel || "Petrol");
  const [transmission, setTransmission] = useState<TransmissionType>(
    editingVehicle?.transmission || "Automatic"
  );
  const [seats, setSeats] = useState(editingVehicle?.seats || 5);
  const [pricePerDay, setPricePerDay] = useState(
    editingVehicle?.pricePerDay || 2500
  );
  const [city, setCity] = useState(
    editingVehicle?.city || branchOptions[0]?.city || "Bengaluru, KA"
  );
  const [registrationNumber, setRegistrationNumber] = useState(
    editingVehicle?.registrationNumber || "KA 03 AB 1234"
  );
  const [status, setStatus] = useState<VehicleStatus>(
    editingVehicle?.status || "available"
  );
  const [kmLimitPerDay, setKmLimitPerDay] = useState(
    editingVehicle?.kmLimitPerDay || 300
  );
  const [odometerKm, setOdometerKm] = useState(
    editingVehicle?.odometerKm || 12000
  );
  const [badge, setBadge] = useState(editingVehicle?.badge || "Popular choice");
  const [imageUrl, setImageUrl] = useState(editingVehicle?.image || "");
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadNote, setUploadNote] = useState<string | null>(null);
  const [instantBooking, setInstantBooking] = useState(
    editingVehicle?.instantBooking ?? true
  );
  const [freeCancellation, setFreeCancellation] = useState(
    editingVehicle?.freeCancellation ?? true
  );
  const [fastagIncluded, setFastagIncluded] = useState(
    editingVehicle?.fastagIncluded ?? true
  );
  const [description, setDescription] = useState(
    editingVehicle?.description ||
      "Well-maintained Indian fleet vehicle with Zero-Dep insurance and 24/7 Pan-India RSA."
  );
  const [saving, setSaving] = useState(false);

  if (!open) return null;

  const previewSrc = imageUrl.trim() || CATEGORY_IMAGE_MAP[category];

  async function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    setUploadNote(null);
    try {
      const res = await uploadVehicleImage(file);
      setImageUrl(res.url);
      setUploadNote(
        res.via === "firebase_storage"
          ? "Uploaded to Firebase Storage — link ready for Firestore"
          : "Image ready to save directly in Firestore"
      );
    } catch (err) {
      setUploadNote(
        err instanceof Error ? err.message : "Could not process image"
      );
    } finally {
      setUploadingImage(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name,
        brand: brand || name.split(" ")[0],
        category,
        subType,
        fuel,
        transmission,
        seats: Number(seats),
        pricePerDay: Number(pricePerDay),
        badge,
        image: imageUrl.trim() || CATEGORY_IMAGE_MAP[category],
        city,
        registrationNumber,
        status,
        freeCancellation,
        instantBooking,
        fastagIncluded,
        kmLimitPerDay: Number(kmLimitPerDay),
        odometerKm: Number(odometerKm),
        description,
      };

      if (editingVehicle) {
        await updateVehicle(editingVehicle.id, payload);
      } else {
        await addVehicle(payload);
      }
      onClose();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#192e27]/45 p-4 backdrop-blur-[2px]">
      <div className="relative max-h-[90vh] w-full max-w-[600px] overflow-y-auto rounded-[16px] border border-[#dfe5de] bg-white p-6 shadow-xl">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 rounded-lg p-1.5 text-[#6b7871] hover:bg-[#f0f3ee]"
        >
          <X className="h-5 w-5" />
        </button>

        <h3 className="text-[20px] font-semibold text-[#192e27]">
          {editingVehicle ? `Edit ${editingVehicle.name}` : "Add Fleet Vehicle"}
        </h3>
        <p className="mt-0.5 text-[12px] text-[#6b7871]">
          Upload a vehicle photo and save directly to Firestore.
        </p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
          {/* Vehicle Image Upload & URL */}
          <div className="rounded-[12px] border border-[#dfe5de] bg-[#f6f8f6] p-3.5">
            <label className="mb-2 block text-[11px] font-semibold text-[#192e27]">
              Vehicle Photo (Upload or Image Link saved to Firestore)
            </label>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="h-[82px] w-[124px] shrink-0 overflow-hidden rounded-[9px] border border-[#dfe5de] bg-white">
                <img
                  src={previewSrc}
                  alt="Vehicle preview"
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="min-w-0 flex-1 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex h-[34px] cursor-pointer items-center gap-1.5 rounded-[8px] bg-[#194c3b] px-3.5 text-[12px] font-semibold text-white hover:bg-[#133b2e]">
                    {uploadingImage ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Upload className="h-3.5 w-3.5" />
                    )}
                    <span>{uploadingImage ? "Uploading..." : "Upload Image"}</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleFileSelect}
                      className="hidden"
                    />
                  </label>
                  {imageUrl && (
                    <button
                      type="button"
                      onClick={() => {
                        setImageUrl("");
                        setUploadNote(null);
                      }}
                      className="text-[11px] font-medium text-[#6b7871] hover:text-[#192e27]"
                    >
                      Use default photo
                    </button>
                  )}
                </div>

                <div className="relative">
                  <LinkIcon className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-[#6b7871]" />
                  <input
                    type="text"
                    value={imageUrl}
                    onChange={(e) => setImageUrl(e.target.value)}
                    placeholder="Or paste image URL (https://...)"
                    className="w-full rounded-[8px] border border-[#dfe5de] bg-white py-1.5 pl-8 pr-3 text-[12px] text-[#192e27] outline-none focus:border-[#194c3b]"
                  />
                </div>
                {uploadNote && (
                  <p className="text-[11px] font-medium text-[#194c3b]">
                    {uploadNote}
                  </p>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[11px] font-medium text-[#6b7871]">
                Vehicle Model Name
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Mahindra Scorpio-N Z8"
                className="w-full rounded-[9px] border border-[#dfe5de] px-3 py-2 text-[13px] outline-none focus:border-[#194c3b]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-[#6b7871]">
                Registration Plate
              </label>
              <input
                type="text"
                required
                value={registrationNumber}
                onChange={(e) => setRegistrationNumber(e.target.value)}
                placeholder="MH 01 XY 4021"
                className="w-full rounded-[9px] border border-[#dfe5de] px-3 py-2 text-[13px] outline-none focus:border-[#194c3b]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div>
              <label className="mb-1 block text-[11px] font-medium text-[#6b7871]">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as VehicleCategory)}
                className="w-full rounded-[9px] border border-[#dfe5de] bg-white px-2.5 py-2 text-[13px]"
              >
                <option value="Cars">Cars</option>
                <option value="Motorcycles">Motorcycles / Bikes</option>
                <option value="Vans">Vans</option>
                <option value="Trucks">Trucks</option>
                <option value="Buses">Buses</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-[#6b7871]">
                Body / Subtype
              </label>
              <input
                type="text"
                required
                value={subType}
                onChange={(e) => setSubType(e.target.value)}
                placeholder="SUV / Sedan / Bike"
                className="w-full rounded-[9px] border border-[#dfe5de] px-2.5 py-2 text-[13px]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-[#6b7871]">
                Fuel
              </label>
              <select
                value={fuel}
                onChange={(e) => setFuel(e.target.value as FuelType)}
                className="w-full rounded-[9px] border border-[#dfe5de] bg-white px-2.5 py-2 text-[13px]"
              >
                <option value="Petrol">Petrol</option>
                <option value="Diesel">Diesel</option>
                <option value="Electric">Electric</option>
                <option value="Hybrid">Hybrid</option>
                <option value="CNG">CNG</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-[#6b7871]">
                Transmission
              </label>
              <select
                value={transmission}
                onChange={(e) =>
                  setTransmission(e.target.value as TransmissionType)
                }
                className="w-full rounded-[9px] border border-[#dfe5de] bg-white px-2.5 py-2 text-[13px]"
              >
                <option value="Automatic">Automatic</option>
                <option value="Manual">Manual</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div>
              <label className="mb-1 block text-[11px] font-medium text-[#6b7871]">
                Daily Rate (₹)
              </label>
              <input
                type="number"
                required
                min={300}
                value={pricePerDay}
                onChange={(e) => setPricePerDay(Number(e.target.value))}
                className="w-full rounded-[9px] border border-[#dfe5de] px-2.5 py-2 text-[13px]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-[#6b7871]">
                Seats
              </label>
              <input
                type="number"
                required
                min={1}
                max={60}
                value={seats}
                onChange={(e) => setSeats(Number(e.target.value))}
                className="w-full rounded-[9px] border border-[#dfe5de] px-2.5 py-2 text-[13px]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-[#6b7871]">
                Hub City
              </label>
              <select
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full rounded-[9px] border border-[#dfe5de] bg-white px-2.5 py-2 text-[13px]"
              >
                {branchOptions.map((b) => (
                  <option key={b.id} value={b.city}>
                    {b.city}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-[#6b7871]">
                Fleet Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as VehicleStatus)}
                className="w-full rounded-[9px] border border-[#dfe5de] bg-white px-2.5 py-2 text-[13px]"
              >
                <option value="available">Available</option>
                <option value="on_rent">On rent</option>
                <option value="maintenance">Maintenance</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="mb-1 block text-[11px] font-medium text-[#6b7871]">
                Brand
              </label>
              <input
                type="text"
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                placeholder="Mahindra / Tata"
                className="w-full rounded-[9px] border border-[#dfe5de] px-2.5 py-2 text-[13px]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-[#6b7871]">
                km / day limit
              </label>
              <input
                type="number"
                value={kmLimitPerDay}
                onChange={(e) => setKmLimitPerDay(Number(e.target.value))}
                className="w-full rounded-[9px] border border-[#dfe5de] px-2.5 py-2 text-[13px]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-[#6b7871]">
                Badge label
              </label>
              <input
                type="text"
                value={badge}
                onChange={(e) => setBadge(e.target.value)}
                className="w-full rounded-[9px] border border-[#dfe5de] px-2.5 py-2 text-[13px]"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-5 rounded-[9px] bg-[#f6f8f6] px-4 py-2.5 text-[12px]">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={instantBooking}
                onChange={(e) => setInstantBooking(e.target.checked)}
                className="accent-[#194c3b]"
              />
              Instant booking
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={freeCancellation}
                onChange={(e) => setFreeCancellation(e.target.checked)}
                className="accent-[#194c3b]"
              />
              Free cancellation
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={fastagIncluded}
                onChange={(e) => setFastagIncluded(e.target.checked)}
                className="accent-[#194c3b]"
              />
              FASTag included
            </label>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-medium text-[#6b7871]">
              Odometer (km) &amp; Notes
            </label>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              <input
                type="number"
                value={odometerKm}
                onChange={(e) => setOdometerKm(Number(e.target.value))}
                className="rounded-[9px] border border-[#dfe5de] px-3 py-2 text-[13px]"
              />
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="rounded-[9px] border border-[#dfe5de] px-3 py-2 text-[13px] sm:col-span-2"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="h-[42px] rounded-[9px] border border-[#dfe5de] px-5 text-[13px] font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || uploadingImage}
              className="h-[42px] rounded-[9px] bg-[#194c3b] px-6 text-[13px] font-semibold text-white hover:bg-[#133b2e] disabled:opacity-60"
            >
              {saving
                ? "Saving..."
                : editingVehicle
                ? "Save Changes"
                : "Add Vehicle"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
