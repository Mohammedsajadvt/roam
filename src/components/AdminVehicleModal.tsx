"use client";

import React, { useMemo, useState } from "react";
import { Upload, X, Link as LinkIcon, Loader2 } from "lucide-react";
import { useRoamStore } from "@/lib/roam-store";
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
  const { branches, vehicles, addVehicle, updateVehicle } = useRoamStore();

  const knownCities = useMemo(() => {
    const set = new Set<string>();
    branches.forEach((b) => set.add(b.city));
    vehicles.forEach((v) => set.add(v.city));
    return Array.from(set);
  }, [branches, vehicles]);

  const [name, setName] = useState(editingVehicle?.name ?? "");
  const [brand, setBrand] = useState(editingVehicle?.brand ?? "");
  const [category, setCategory] = useState<VehicleCategory | "">(
    editingVehicle?.category ?? ""
  );
  const [subType, setSubType] = useState(editingVehicle?.subType ?? "");
  const [fuel, setFuel] = useState<FuelType | "">(editingVehicle?.fuel ?? "");
  const [transmission, setTransmission] = useState<TransmissionType | "">(
    editingVehicle?.transmission ?? ""
  );
  const [seats, setSeats] = useState(
    editingVehicle ? String(editingVehicle.seats) : ""
  );
  const [pricePerDay, setPricePerDay] = useState(
    editingVehicle ? String(editingVehicle.pricePerDay) : ""
  );
  const [city, setCity] = useState(editingVehicle?.city ?? "");
  const [registrationNumber, setRegistrationNumber] = useState(
    editingVehicle?.registrationNumber ?? ""
  );
  const [status, setStatus] = useState<VehicleStatus>(
    editingVehicle?.status ?? "available"
  );
  const [kmLimitPerDay, setKmLimitPerDay] = useState(
    editingVehicle ? String(editingVehicle.kmLimitPerDay) : ""
  );
  const [odometerKm, setOdometerKm] = useState(
    editingVehicle ? String(editingVehicle.odometerKm) : ""
  );
  const [badge, setBadge] = useState(editingVehicle?.badge ?? "");
  const [imageUrl, setImageUrl] = useState(editingVehicle?.image ?? "");
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadNote, setUploadNote] = useState<string | null>(null);
  const [instantBooking, setInstantBooking] = useState(
    editingVehicle?.instantBooking ?? false
  );
  const [freeCancellation, setFreeCancellation] = useState(
    editingVehicle?.freeCancellation ?? false
  );
  const [fastagIncluded, setFastagIncluded] = useState(
    editingVehicle?.fastagIncluded ?? false
  );
  const [description, setDescription] = useState(
    editingVehicle?.description ?? ""
  );
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  if (!open) return null;

  const fallbackPreview =
    category && CATEGORY_IMAGE_MAP[category]
      ? CATEGORY_IMAGE_MAP[category]
      : "/images/vehicle-suv.png";
  const previewSrc = imageUrl.trim() || fallbackPreview;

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
    setFormError(null);
    if (!category || !fuel || !transmission) {
      setFormError("Please select category, fuel type, and transmission.");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        brand: brand.trim() || name.trim().split(" ")[0] || "",
        category,
        subType: subType.trim(),
        fuel,
        transmission,
        seats: Number(seats),
        pricePerDay: Number(pricePerDay),
        badge: badge.trim() || category,
        image: imageUrl.trim() || CATEGORY_IMAGE_MAP[category],
        city: city.trim(),
        registrationNumber: registrationNumber.trim().toUpperCase(),
        status,
        freeCancellation,
        instantBooking,
        fastagIncluded,
        kmLimitPerDay: kmLimitPerDay ? Number(kmLimitPerDay) : 0,
        odometerKm: odometerKm ? Number(odometerKm) : 0,
        description: description.trim(),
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
          Enter vehicle details and save directly to Firestore.
        </p>

        {formError && (
          <div className="mt-3 rounded-[8px] border border-red-200 bg-red-50 px-3 py-2 text-[12px] text-red-700">
            {formError}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
          {/* Vehicle Image Upload & URL */}
          <div className="rounded-[12px] border border-[#dfe5de] bg-[#f6f8f6] p-3.5">
            <label className="mb-2 block text-[11px] font-semibold text-[#192e27]">
              Vehicle Photo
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
                    <span>
                      {uploadingImage ? "Uploading..." : "Upload Image"}
                    </span>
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
                      Clear photo
                    </button>
                  )}
                </div>

                <div className="relative">
                  <LinkIcon className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-[#6b7871]" />
                  <input
                    type="text"
                    value={imageUrl}
                    onChange={(e) => setImageUrl(e.target.value)}
                    placeholder="Enter or paste image URL"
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
                Vehicle Name
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter vehicle name"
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
                placeholder="Enter registration number"
                className="w-full rounded-[9px] border border-[#dfe5de] px-3 py-2 text-[13px] outline-none focus:border-[#194c3b]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div>
              <label className="mb-1 block text-[11px] font-medium text-[#6b7871]">
                Vehicle Type
              </label>
              <select
                required
                value={category}
                onChange={(e) => setCategory(e.target.value as VehicleCategory)}
                className="w-full rounded-[9px] border border-[#dfe5de] bg-white px-2.5 py-2 text-[13px]"
              >
                <option value="">Select type</option>
                <option value="Cars">Car</option>
                <option value="Motorcycles">Bike / Scooter</option>
                <option value="Vans">Van</option>
                <option value="Trucks">Truck</option>
                <option value="Buses">Bus</option>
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
                placeholder="Enter subtype"
                className="w-full rounded-[9px] border border-[#dfe5de] px-2.5 py-2 text-[13px]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-[#6b7871]">
                Fuel
              </label>
              <select
                required
                value={fuel}
                onChange={(e) => setFuel(e.target.value as FuelType)}
                className="w-full rounded-[9px] border border-[#dfe5de] bg-white px-2.5 py-2 text-[13px]"
              >
                <option value="">Select fuel</option>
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
                required
                value={transmission}
                onChange={(e) =>
                  setTransmission(e.target.value as TransmissionType)
                }
                className="w-full rounded-[9px] border border-[#dfe5de] bg-white px-2.5 py-2 text-[13px]"
              >
                <option value="">Select</option>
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
                min={1}
                value={pricePerDay}
                onChange={(e) => setPricePerDay(e.target.value)}
                placeholder="Enter rate"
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
                onChange={(e) => setSeats(e.target.value)}
                placeholder="Enter seats"
                className="w-full rounded-[9px] border border-[#dfe5de] px-2.5 py-2 text-[13px]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-[#6b7871]">
                Hub City
              </label>
              <input
                type="text"
                required
                list="roam-hub-cities"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Enter city"
                className="w-full rounded-[9px] border border-[#dfe5de] px-2.5 py-2 text-[13px]"
              />
              <datalist id="roam-hub-cities">
                {knownCities.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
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
                placeholder="Enter brand"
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
                onChange={(e) => setKmLimitPerDay(e.target.value)}
                placeholder="Enter km/day"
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
                placeholder="Enter badge"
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
              Odometer (km) &amp; Description
            </label>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              <input
                type="number"
                value={odometerKm}
                onChange={(e) => setOdometerKm(e.target.value)}
                placeholder="Enter odometer km"
                className="rounded-[9px] border border-[#dfe5de] px-3 py-2 text-[13px]"
              />
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Enter vehicle description"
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
