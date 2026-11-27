"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Check, ChevronDown, Heart, SlidersHorizontal, X, HelpCircle, PhoneCall } from "lucide-react";
import { useRoamStore } from "@/lib/roam-store";
import { TransmissionType, Vehicle, VehicleCategory } from "@/lib/types";
import { addDaysISO, formatINR, todayISO } from "@/lib/format";
import { INDIAN_BRANCHES } from "@/lib/indian-seed";
import ClientNavbar from "./ClientNavbar";
import MobileClientNav from "./MobileClientNav";
import VehicleBookingModal from "./VehicleBookingModal";

type CategoryTab = "All" | VehicleCategory;
type SortOption = "recommended" | "price_asc" | "price_desc" | "rating_desc";

const MAX_BUDGET_CAP = 18000;
const MIN_BUDGET_CAP = 500;

export default function ClientDiscoverView() {
  const {
    vehicles,
    branches,
    savedVehicleIds,
    toggleSavedVehicle,
    dataSource,
  } = useRoamStore();

  const cityOptions = useMemo(() => {
    const set = new Set<string>();
    branches.forEach((b) => set.add(b.city));
    vehicles.forEach((v) => set.add(v.city));
    if (set.size === 0) {
      INDIAN_BRANCHES.forEach((b) => set.add(b.city));
    }
    return Array.from(set);
  }, [branches, vehicles]);

  const listingsRef = useRef<HTMLDivElement>(null);

  // Search bar state (Indian defaults)
  const [selectedCity, setSelectedCity] = useState<string>("All India");
  const [pickupDate, setPickupDate] = useState<string>("2026-11-28");
  const [pickupTime, setPickupTime] = useState<string>("10:00");
  const [returnDate, setReturnDate] = useState<string>("2026-12-01");
  const [returnTime, setReturnTime] = useState<string>("10:00");

  useEffect(() => {
    queueMicrotask(() => {
      const base = todayISO();
      setPickupDate(addDaysISO(base, 1));
      setReturnDate(addDaysISO(base, 4));
    });
  }, []);

  // Category & filter state
  const [category, setCategory] = useState<CategoryTab>("All");
  const [selectedTypes, setSelectedTypes] = useState<VehicleCategory[]>([]);
  const [minPrice, setMinPrice] = useState<number>(MIN_BUDGET_CAP);
  const [maxPrice, setMaxPrice] = useState<number>(MAX_BUDGET_CAP);
  const [transmissions, setTransmissions] = useState<TransmissionType[]>([]);
  const [seatBuckets, setSeatBuckets] = useState<Array<"2-4" | "5-7" | "8+">>([]);
  const [freeCancelOnly, setFreeCancelOnly] = useState<boolean>(false);
  const [electricOnly, setElectricOnly] = useState<boolean>(false);
  const [instantOnly, setInstantOnly] = useState<boolean>(false);
  const [sortBy, setSortBy] = useState<SortOption>("recommended");
  const [showAll, setShowAll] = useState<boolean>(false);

  // Modals / Drawers
  const [mobileFilterOpen, setMobileFilterOpen] = useState<boolean>(false);
  const [supportOpen, setSupportOpen] = useState<boolean>(false);
  const [activeVehicle, setActiveVehicle] = useState<Vehicle | null>(null);

  const categoryCounts = useMemo(() => {
    const cityFiltered =
      selectedCity === "All India"
        ? vehicles
        : vehicles.filter((v) => v.city === selectedCity);
    return {
      All: cityFiltered.length,
      Cars: cityFiltered.filter((v) => v.category === "Cars").length,
      Motorcycles: cityFiltered.filter((v) => v.category === "Motorcycles").length,
      Vans: cityFiltered.filter((v) => v.category === "Vans").length,
      Trucks: cityFiltered.filter((v) => v.category === "Trucks").length,
      Buses: cityFiltered.filter((v) => v.category === "Buses").length,
    };
  }, [vehicles, selectedCity]);

  const filteredVehicles = useMemo(() => {
    const list = vehicles.filter((v) => {
      if (selectedCity !== "All India" && v.city !== selectedCity) return false;
      if (category !== "All" && v.category !== category) return false;
      if (selectedTypes.length > 0 && !selectedTypes.includes(v.category)) {
        return false;
      }
      if (v.pricePerDay < minPrice) return false;
      if (maxPrice < MAX_BUDGET_CAP && v.pricePerDay > maxPrice) return false;
      if (transmissions.length > 0 && !transmissions.includes(v.transmission)) {
        return false;
      }
      if (seatBuckets.length > 0) {
        const matchesSeat = seatBuckets.some((b) => {
          if (b === "2-4") return v.seats >= 2 && v.seats <= 4;
          if (b === "5-7") return v.seats >= 5 && v.seats <= 7;
          return v.seats >= 8;
        });
        if (!matchesSeat) return false;
      }
      if (freeCancelOnly && !v.freeCancellation) return false;
      if (electricOnly && v.fuel !== "Electric") return false;
      if (instantOnly && !v.instantBooking) return false;
      return true;
    });

    const sorted = [...list];
    if (sortBy === "price_asc") {
      sorted.sort((a, b) => a.pricePerDay - b.pricePerDay);
    } else if (sortBy === "price_desc") {
      sorted.sort((a, b) => b.pricePerDay - a.pricePerDay);
    } else if (sortBy === "rating_desc") {
      sorted.sort((a, b) => b.rating - a.rating || b.tripsCount - a.tripsCount);
    } else {
      sorted.sort((a, b) => {
        // Put available vehicles first in recommended order
        const aAvail = a.status === "available" ? 0 : a.status === "on_rent" ? 1 : 2;
        const bAvail = b.status === "available" ? 0 : b.status === "on_rent" ? 1 : 2;
        if (aAvail !== bAvail) return aAvail - bAvail;
        return b.tripsCount - a.tripsCount;
      });
    }
    return sorted;
  }, [
    vehicles,
    selectedCity,
    category,
    selectedTypes,
    minPrice,
    maxPrice,
    transmissions,
    seatBuckets,
    freeCancelOnly,
    electricOnly,
    instantOnly,
    sortBy,
  ]);

  const visibleVehicles = showAll ? filteredVehicles : filteredVehicles.slice(0, 6);

  function resetFilters() {
    setCategory("All");
    setSelectedTypes([]);
    setSelectedCity("All India");
    setMinPrice(MIN_BUDGET_CAP);
    setMaxPrice(MAX_BUDGET_CAP);
    setTransmissions([]);
    setSeatBuckets([]);
    setFreeCancelOnly(false);
    setElectricOnly(false);
    setInstantOnly(false);
    setSortBy("recommended");
  }

  function toggleVehicleType(t: VehicleCategory) {
    setSelectedTypes((prev) =>
      prev.includes(t) ? prev.filter((item) => item !== t) : [...prev, t]
    );
  }

  function toggleTransmission(t: TransmissionType) {
    setTransmissions((prev) =>
      prev.includes(t) ? prev.filter((item) => item !== t) : [...prev, t]
    );
  }

  function toggleSeatBucket(bucket: "2-4" | "5-7" | "8+") {
    setSeatBuckets((prev) =>
      prev.includes(bucket) ? prev.filter((b) => b !== bucket) : [...prev, bucket]
    );
  }

  const minPercent =
    ((minPrice - MIN_BUDGET_CAP) / (MAX_BUDGET_CAP - MIN_BUDGET_CAP)) * 100;
  const maxPercent =
    ((maxPrice - MIN_BUDGET_CAP) / (MAX_BUDGET_CAP - MIN_BUDGET_CAP)) * 100;

  const filterPanelContent = (
    <div>
      <div className="flex items-center justify-between">
        <h3 className="text-[17px] font-semibold text-[#192e27]">Filters</h3>
        <button
          type="button"
          onClick={resetFilters}
          className="text-[12px] font-medium text-[#194c3b] hover:underline"
        >
          Reset
        </button>
      </div>

      {/* Vehicle type */}
      <div className="mt-6">
        <p className="text-[13px] font-semibold text-[#192e27]">Vehicle type</p>
        <div className="mt-3 space-y-2.5">
          {(
            [
              { id: "Cars", label: "Car (SUV / Sedan)" },
              { id: "Motorcycles", label: "Bike / Scooter" },
              { id: "Vans", label: "Van / Traveller" },
              { id: "Trucks", label: "Truck / LCV" },
              { id: "Buses", label: "Bus / Coach" },
            ] as const
          ).map((vt) => {
            const checked = selectedTypes.includes(vt.id);
            return (
              <label
                key={vt.id}
                className="flex cursor-pointer items-center gap-2.5 text-[13px] text-[#6b7871]"
              >
                <button
                  type="button"
                  onClick={() => toggleVehicleType(vt.id)}
                  aria-pressed={checked}
                  className={`flex h-4 w-4 items-center justify-center rounded-[4px] border transition ${
                    checked
                      ? "border-[#194c3b] bg-[#194c3b] text-white"
                      : "border-[#dfe5de] bg-white"
                  }`}
                >
                  {checked && <Check className="h-3 w-3 stroke-[3]" />}
                </button>
                <span className={checked ? "font-medium text-[#192e27]" : ""}>
                  {vt.label}
                </span>
              </label>
            );
          })}
        </div>
      </div>

      {/* Daily budget */}
      <div className="mt-7">
        <p className="text-[13px] font-semibold text-[#192e27]">Daily budget</p>
        <div className="mt-3 flex items-center justify-between text-[13px] text-[#6b7871]">
          <span>{formatINR(minPrice)}</span>
          <span>
            {maxPrice >= MAX_BUDGET_CAP
              ? `${formatINR(MAX_BUDGET_CAP)}+`
              : formatINR(maxPrice)}
          </span>
        </div>

        <div className="relative mt-4 h-5">
          <div className="absolute top-2 h-[4px] w-full rounded-[2px] bg-[#dfe5de]" />
          <div
            className="absolute top-2 h-[4px] rounded-[2px] bg-[#194c3b]"
            style={{
              left: `${minPercent}%`,
              width: `${Math.max(4, maxPercent - minPercent)}%`,
            }}
          />
          <input
            type="range"
            aria-label="Minimum daily budget"
            min={MIN_BUDGET_CAP}
            max={MAX_BUDGET_CAP - 500}
            step={500}
            value={minPrice}
            onChange={(e) =>
              setMinPrice(Math.min(Number(e.target.value), maxPrice - 500))
            }
            className="roam-range absolute inset-x-0 top-0 h-5 w-full"
          />
          <input
            type="range"
            aria-label="Maximum daily budget"
            min={MIN_BUDGET_CAP + 500}
            max={MAX_BUDGET_CAP}
            step={500}
            value={maxPrice}
            onChange={(e) =>
              setMaxPrice(Math.max(Number(e.target.value), minPrice + 500))
            }
            className="roam-range absolute inset-x-0 top-0 h-5 w-full"
          />
        </div>
      </div>

      {/* Transmission */}
      <div className="mt-7">
        <p className="text-[13px] font-semibold text-[#192e27]">Transmission</p>
        <div className="mt-3 space-y-2.5">
          {(["Automatic", "Manual"] as const).map((t) => {
            const checked = transmissions.includes(t);
            return (
              <label
                key={t}
                className="flex cursor-pointer items-center gap-2.5 text-[13px] text-[#6b7871]"
              >
                <button
                  type="button"
                  onClick={() => toggleTransmission(t)}
                  aria-pressed={checked}
                  className={`flex h-4 w-4 items-center justify-center rounded-[4px] border transition ${
                    checked
                      ? "border-[#194c3b] bg-[#194c3b] text-white"
                      : "border-[#dfe5de] bg-white"
                  }`}
                >
                  {checked && <Check className="h-3 w-3 stroke-[3]" />}
                </button>
                <span className={checked ? "font-medium text-[#192e27]" : ""}>
                  {t}
                </span>
              </label>
            );
          })}
        </div>
      </div>

      {/* Seats */}
      <div className="mt-7">
        <p className="text-[13px] font-semibold text-[#192e27]">Seats</p>
        <div className="mt-3 space-y-2.5">
          {(
            [
              { id: "2-4", label: "2–4 seats" },
              { id: "5-7", label: "5–7 seats" },
              { id: "8+", label: "8+ seats" },
            ] as const
          ).map((sb) => {
            const checked = seatBuckets.includes(sb.id);
            return (
              <label
                key={sb.id}
                className="flex cursor-pointer items-center gap-2.5 text-[13px] text-[#6b7871]"
              >
                <button
                  type="button"
                  onClick={() => toggleSeatBucket(sb.id)}
                  aria-pressed={checked}
                  className={`flex h-4 w-4 items-center justify-center rounded-[4px] border transition ${
                    checked
                      ? "border-[#194c3b] bg-[#194c3b] text-white"
                      : "border-[#dfe5de] bg-white"
                  }`}
                >
                  {checked && <Check className="h-3 w-3 stroke-[3]" />}
                </button>
                <span className={checked ? "font-medium text-[#192e27]" : ""}>
                  {sb.label}
                </span>
              </label>
            );
          })}
        </div>
      </div>

      {/* Good to know */}
      <div className="mt-7">
        <p className="text-[13px] font-semibold text-[#192e27]">Good to know</p>
        <div className="mt-3 space-y-2.5">
          {[
            {
              label: "Free cancellation",
              checked: freeCancelOnly,
              toggle: () => setFreeCancelOnly((v) => !v),
            },
            {
              label: "Electric vehicles",
              checked: electricOnly,
              toggle: () => setElectricOnly((v) => !v),
            },
            {
              label: "Instant booking",
              checked: instantOnly,
              toggle: () => setInstantOnly((v) => !v),
            },
          ].map((item) => (
            <label
              key={item.label}
              className="flex cursor-pointer items-center gap-2.5 text-[13px] text-[#6b7871]"
            >
              <button
                type="button"
                onClick={item.toggle}
                aria-pressed={item.checked}
                className={`flex h-4 w-4 items-center justify-center rounded-[4px] border transition ${
                  item.checked
                    ? "border-[#194c3b] bg-[#194c3b] text-white"
                    : "border-[#dfe5de] bg-white"
                }`}
              >
                {item.checked && <Check className="h-3 w-3 stroke-[3]" />}
              </button>
              <span className={item.checked ? "font-medium text-[#192e27]" : ""}>
                {item.label}
              </span>
            </label>
          ))}
        </div>
      </div>

      <button
        type="button"
        onClick={() => setSupportOpen(true)}
        className="mt-9 inline-flex items-center gap-1.5 text-[12px] font-medium text-[#194c3b] hover:underline"
      >
        <HelpCircle className="h-3.5 w-3.5" />
        Need a hand? We’re here.
      </button>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#f6f8f6] pb-24 lg:pb-14">
      <ClientNavbar />

      <main className="mx-auto max-w-[1440px] px-5 pt-4 lg:px-10 lg:pt-4">
        {/* HERO AND RENTAL SEARCH */}
        <section className="relative">
          {/* Desktop Hero */}
          <div className="relative hidden overflow-hidden rounded-[20px] bg-[#194c3b] lg:block lg:h-[344px]">
            <div className="relative z-10 flex h-full flex-col justify-between p-8">
              <div>
                <p className="text-[11px] font-semibold tracking-[0.04em] text-[#d8f36a]">
                  MORE WAYS TO GET THERE · PAN-INDIA FLEET
                </p>
                <h1 className="mt-3 text-[48px] font-semibold leading-[1.2] text-white">
                  Your journey.
                  <br />
                  Your kind of ride.
                </h1>
                <p className="mt-3 max-w-[380px] text-[16px] leading-[1.4] text-[#dae8dd]">
                  From city errands to your next great Indian highway escape. Find
                  the right vehicle, all in one place.
                </p>
              </div>
              <div>
                <button
                  type="button"
                  onClick={() =>
                    listingsRef.current?.scrollIntoView({ behavior: "smooth" })
                  }
                  className="inline-flex h-[40px] items-center gap-2.5 rounded-[9px] bg-[#d8f36a] px-4 text-[14px] font-semibold text-[#192e27] transition hover:brightness-95"
                >
                  <img
                    src="/icons/arrow.svg"
                    alt=""
                    width={18}
                    height={18}
                    className="h-[18px] w-[18px]"
                  />
                  Explore the fleet
                </button>
              </div>
            </div>

            <div className="absolute right-0 top-0 h-[344px] w-[54%] overflow-hidden rounded-[20px]">
              <img
                src="/images/hero-suv.png"
                alt="Roam coastal SUV adventure"
                className="h-full w-full object-cover"
              />
            </div>
          </div>

          {/* Mobile Hero matching Figma */}
          <div className="overflow-hidden rounded-[16px] bg-[#194c3b] lg:hidden">
            <div className="px-5 pb-4 pt-4">
              <p className="text-[9px] font-semibold tracking-[0.04em] text-[#d8f36a]">
                YOUR NEXT CHAPTER STARTS HERE
              </p>
              <h1 className="mt-1.5 text-[30px] font-semibold leading-[1.25] text-white">
                Your journey.
                <br />
                Your kind of ride.
              </h1>
            </div>
            <div className="h-[125px] w-full overflow-hidden">
              <img
                src="/images/hero-suv-mobile.png"
                alt="Roam SUV"
                className="h-full w-full object-cover"
              />
            </div>
          </div>

          {/* Floating Rental Search Card */}
          <div className="relative z-20 mx-2.5 -mt-6 rounded-[12px] border border-[#dfe5de] bg-white p-4 shadow-sm lg:mx-6 lg:-mt-[25px] lg:flex lg:h-[100px] lg:items-center lg:justify-between lg:rounded-[14px] lg:px-6 lg:py-0">
            <div className="grid grid-cols-1 gap-3 lg:flex lg:flex-1 lg:items-center lg:gap-8">
              {/* Pick-up location */}
              <div className="flex items-center gap-3.5 lg:min-w-[230px]">
                <img
                  src="/icons/pin.svg"
                  alt=""
                  width={20}
                  height={20}
                  className="h-5 w-5 shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <label className="block text-[10px] font-medium text-[#6b7871] lg:text-[11px]">
                    Pick-up location
                  </label>
                  <select
                    aria-label="Pick-up city"
                    value={selectedCity}
                    onChange={(e) => setSelectedCity(e.target.value)}
                    className="w-full cursor-pointer bg-transparent text-[14px] font-medium text-[#192e27] outline-none"
                  >
                    <option value="All India">All India (All hubs)</option>
                    {cityOptions.map((city) => (
                      <option key={city} value={city}>
                        {city}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="h-px w-full bg-[#dfe5de] lg:h-10 lg:w-px" />

              {/* Dates row on mobile / inline on desktop */}
              <div className="grid grid-cols-2 gap-3 lg:flex lg:items-center lg:gap-8">
                <div className="flex items-center gap-3">
                  <img
                    src="/icons/calendar.svg"
                    alt=""
                    width={20}
                    height={20}
                    className="h-5 w-5 shrink-0"
                  />
                  <div>
                    <label className="block text-[10px] font-medium text-[#6b7871] lg:text-[11px]">
                      Pick-up date
                    </label>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="date"
                        aria-label="Pick-up date"
                        value={pickupDate}
                        onChange={(e) => setPickupDate(e.target.value)}
                        className="w-[118px] bg-transparent text-[12px] font-medium text-[#192e27] outline-none lg:w-[130px] lg:text-[14px]"
                      />
                      <input
                        type="time"
                        aria-label="Pick-up time"
                        value={pickupTime}
                        onChange={(e) => setPickupTime(e.target.value)}
                        className="hidden bg-transparent text-[13px] font-medium text-[#6b7871] outline-none xl:block"
                      />
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <img
                    src="/icons/calendar.svg"
                    alt=""
                    width={20}
                    height={20}
                    className="hidden h-5 w-5 shrink-0 lg:block"
                  />
                  <div>
                    <label className="block text-[10px] font-medium text-[#6b7871] lg:text-[11px]">
                      Return date
                    </label>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="date"
                        aria-label="Return date"
                        min={pickupDate}
                        value={returnDate}
                        onChange={(e) => setReturnDate(e.target.value)}
                        className="w-[118px] bg-transparent text-[12px] font-medium text-[#192e27] outline-none lg:w-[130px] lg:text-[14px]"
                      />
                      <input
                        type="time"
                        aria-label="Return time"
                        value={returnTime}
                        onChange={(e) => setReturnTime(e.target.value)}
                        className="hidden bg-transparent text-[13px] font-medium text-[#6b7871] outline-none xl:block"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() =>
                listingsRef.current?.scrollIntoView({ behavior: "smooth" })
              }
              className="mt-4 flex h-[50px] w-full items-center justify-center gap-2.5 rounded-[9px] bg-[#194c3b] text-[14px] font-semibold text-white transition hover:bg-[#133b2e] lg:mt-0 lg:w-[238px]"
            >
              <img
                src="/icons/search.svg"
                alt=""
                width={18}
                height={18}
                className="h-[18px] w-[18px]"
              />
              Find my ride
            </button>
          </div>
        </section>

        {/* BROWSE VEHICLE CATEGORIES */}
        <section className="mt-8 px-0 lg:mt-10 lg:px-6">
          <h2 className="text-[21px] font-semibold text-[#192e27] lg:text-[22px]">
            A ride for every plan
          </h2>
          <p className="mt-1 hidden text-[13px] text-[#6b7871] lg:block">
            Choose your category and make it yours.
          </p>

          <div className="mt-4 flex flex-wrap gap-2.5 lg:mt-5 lg:gap-3">
            {(
              [
                { key: "All", label: "All vehicles", count: categoryCounts.All },
                { key: "Cars", label: "Cars", count: categoryCounts.Cars },
                {
                  key: "Motorcycles",
                  label: "Bikes",
                  count: categoryCounts.Motorcycles,
                },
                { key: "Vans", label: "Vans", count: categoryCounts.Vans },
                { key: "Trucks", label: "Trucks", count: categoryCounts.Trucks },
                { key: "Buses", label: "Buses", count: categoryCounts.Buses },
              ] as const
            ).map((tab) => {
              const active = category === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setCategory(tab.key)}
                  className={`inline-flex h-[36px] items-center justify-center gap-2 rounded-[9px] border px-4 text-[13px] font-semibold transition lg:h-[42px] lg:px-6 lg:text-[14px] ${
                    active
                      ? "border-[#194c3b] bg-[#194c3b] text-white"
                      : "border-[#dfe5de] bg-white text-[#192e27] hover:border-[#194c3b]/40"
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`text-[12px] ${
                      active ? "text-[#d8f36a]" : "text-[#6b7871]"
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* VEHICLE MARKETPLACE */}
        <section
          ref={listingsRef}
          className="mt-7 flex flex-col gap-7 lg:mt-8 lg:flex-row lg:px-6"
        >
          {/* Desktop Filter Sidebar */}
          <aside className="hidden w-[234px] shrink-0 self-start rounded-[12px] border border-[#dfe5de] bg-white p-5 lg:block">
            {filterPanelContent}
          </aside>

          {/* Listings Column */}
          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-[22px] font-semibold text-[#192e27] lg:text-[23px]">
                  <span className="lg:hidden">Find your next ride</span>
                  <span className="hidden lg:inline">
                    Available for your next adventure
                  </span>
                </h2>
                <p className="mt-1 text-[12px] text-[#6b7871] lg:text-[13px]">
                  {filteredVehicles.length} vehicles · Prices include basic
                  insurance &amp; FASTag
                </p>
              </div>

              {/* Mobile filter trigger */}
              <button
                type="button"
                aria-label="Open filters"
                onClick={() => setMobileFilterOpen(true)}
                className="flex h-[44px] w-[48px] items-center justify-center rounded-[8px] border border-[#dfe5de] bg-white text-[#192e27] lg:hidden"
              >
                <SlidersHorizontal className="h-5 w-5" />
              </button>

              {/* Desktop sort dropdown */}
              <div className="relative hidden lg:block">
                <select
                  aria-label="Sort vehicles"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortOption)}
                  className="h-[40px] cursor-pointer appearance-none rounded-[9px] border border-[#dfe5de] bg-white pl-4 pr-9 text-[14px] font-semibold text-[#192e27] outline-none hover:border-[#194c3b]/40"
                >
                  <option value="recommended">Recommended</option>
                  <option value="price_asc">Price: Low to High</option>
                  <option value="price_desc">Price: High to Low</option>
                  <option value="rating_desc">Highest Rated</option>
                </select>
                <ChevronDown className="pointer-events-none absolute right-3 top-3 h-4 w-4 text-[#192e27]" />
              </div>
            </div>

            {dataSource === "loading" ? (
              <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {[1, 2, 3].map((idx) => (
                  <div
                    key={idx}
                    className="h-[266px] animate-pulse rounded-[12px] border border-[#dfe5de] bg-white p-4"
                  >
                    <div className="h-[130px] rounded-[10px] bg-[#f0f3ee]" />
                    <div className="mt-4 h-4 w-2/3 rounded bg-[#f0f3ee]" />
                    <div className="mt-2 h-3 w-1/2 rounded bg-[#f0f3ee]" />
                  </div>
                ))}
              </div>
            ) : vehicles.length === 0 ? (
              <div className="mt-6 rounded-[12px] border border-[#dfe5de] bg-white p-10 text-center">
                <p className="text-[18px] font-semibold text-[#192e27]">
                  No vehicles available right now
                </p>
                <p className="mx-auto mt-1.5 max-w-md text-[13px] text-[#6b7871]">
                  Fleet vehicles added from the Admin Console will appear here
                  automatically.
                </p>
                <Link
                  href="/admin"
                  className="mt-5 inline-flex h-[42px] items-center justify-center rounded-[9px] bg-[#194c3b] px-6 text-[13px] font-semibold text-white hover:bg-[#133b2e]"
                >
                  Open Admin Console →
                </Link>
              </div>
            ) : filteredVehicles.length === 0 ? (
              <div className="mt-6 rounded-[12px] border border-[#dfe5de] bg-white p-10 text-center">
                <p className="text-[16px] font-semibold text-[#192e27]">
                  No Indian fleet vehicles match those filters
                </p>
                <p className="mt-1 text-[13px] text-[#6b7871]">
                  Try widening your daily ₹ budget or switching vehicle types.
                </p>
                <button
                  type="button"
                  onClick={resetFilters}
                  className="mt-4 inline-flex h-[40px] items-center justify-center rounded-[9px] bg-[#194c3b] px-5 text-[13px] font-semibold text-white"
                >
                  Reset all filters
                </button>
              </div>
            ) : (
              <>
                <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
                  {visibleVehicles.map((v) => {
                    const isSaved = savedVehicleIds.includes(v.id);
                    return (
                      <article
                        key={v.id}
                        className="group overflow-hidden rounded-[12px] border border-[#dfe5de] bg-white transition hover:border-[#194c3b]/40 hover:shadow-sm"
                      >
                        <div className="relative h-[148px] w-full overflow-hidden bg-[#f0f3ee] lg:h-[136px]">
                          <img
                            src={v.image}
                            alt={v.name}
                            className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
                          />
                          <span className="absolute left-3 top-3 rounded-[5px] bg-white px-2.5 py-1 text-[10px] font-semibold text-[#194c3b] shadow-xs">
                            {v.status === "maintenance"
                              ? "In service"
                              : v.status === "on_rent"
                              ? "High demand"
                              : v.badge}
                          </span>
                          <button
                            type="button"
                            onClick={() => toggleSavedVehicle(v.id)}
                            aria-label={isSaved ? "Remove from saved" : "Save vehicle"}
                            className="absolute right-3 top-3 flex h-[28px] w-[28px] items-center justify-center rounded-full bg-white shadow-xs transition hover:scale-105"
                          >
                            <Heart
                              className={`h-4 w-4 ${
                                isSaved
                                  ? "fill-[#194c3b] text-[#194c3b]"
                                  : "text-[#192e27]"
                              }`}
                            />
                          </button>
                        </div>

                        <div className="p-4">
                          <div className="flex items-center justify-between text-[10px] font-medium text-[#6b7871]">
                            <span>
                              {v.subType} · {v.fuel}
                            </span>
                            <span>{v.city}</span>
                          </div>

                          <div className="mt-1 flex items-center justify-between gap-2">
                            <h3 className="truncate text-[17px] font-semibold text-[#192e27]">
                              {v.name}
                            </h3>
                            <span className="shrink-0 text-[12px] font-medium text-[#194c3b]">
                              ★ {v.rating.toFixed(1)}
                            </span>
                          </div>

                          <p className="mt-1 text-[12px] text-[#6b7871]">
                            {v.seats} seats &nbsp;·&nbsp; {v.transmission}
                          </p>

                          <div className="my-3 h-px bg-[#dfe5de]" />

                          <div className="flex items-center justify-between">
                            <div className="flex items-baseline gap-1">
                              <span className="text-[20px] font-semibold text-[#192e27]">
                                {formatINR(v.pricePerDay)}
                              </span>
                              <span className="text-[11px] text-[#6b7871]">
                                / day
                              </span>
                            </div>

                            <button
                              type="button"
                              onClick={() => setActiveVehicle(v)}
                              className="inline-flex h-[32px] items-center justify-center rounded-[9px] bg-[#f0f3ee] px-3.5 text-[13px] font-semibold text-[#194c3b] transition hover:bg-[#194c3b] hover:text-white"
                            >
                              View details
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>

                {filteredVehicles.length > 6 && (
                  <div className="mt-6 flex justify-center">
                    <button
                      type="button"
                      onClick={() => setShowAll((s) => !s)}
                      className="inline-flex h-[46px] w-full items-center justify-center rounded-[9px] border border-[#dfe5de] bg-white px-8 text-[14px] font-semibold text-[#194c3b] transition hover:bg-[#f0f3ee] lg:w-auto"
                    >
                      {showAll
                        ? "Show fewer vehicles"
                        : `Show all ${filteredVehicles.length} vehicles`}
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </section>

        {/* RENTAL ASSURANCE BANNER */}
        <section className="mt-8 lg:px-6">
          <div className="grid grid-cols-1 gap-4 rounded-[12px] bg-[#e9eee5] px-6 py-5 md:grid-cols-3 md:items-center">
            <div className="flex items-center gap-3.5">
              <img
                src="/icons/check-outline.svg"
                alt=""
                width={24}
                height={24}
                className="h-6 w-6 shrink-0"
              />
              <div>
                <p className="text-[14px] font-semibold text-[#192e27]">
                  Free cancellation
                </p>
                <p className="text-[12px] text-[#6b7871]">
                  Plans change. We get it.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3.5">
              <img
                src="/icons/check-outline.svg"
                alt=""
                width={24}
                height={24}
                className="h-6 w-6 shrink-0"
              />
              <div>
                <p className="text-[14px] font-semibold text-[#192e27]">
                  No hidden fees
                </p>
                <p className="text-[12px] text-[#6b7871]">
                  Transparent INR + GST pricing with FASTag ready.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3.5">
              <img
                src="/icons/check-outline.svg"
                alt=""
                width={24}
                height={24}
                className="h-6 w-6 shrink-0"
              />
              <div>
                <p className="text-[14px] font-semibold text-[#192e27]">
                  Here for you, 24/7
                </p>
                <p className="text-[12px] text-[#6b7871]">
                  Pan-India roadside assist, every km of the way.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Mobile Filter Drawer */}
      {mobileFilterOpen && (
        <div className="fixed inset-0 z-50 flex items-end bg-[#192e27]/45 lg:hidden">
          <div className="max-h-[85vh] w-full overflow-y-auto rounded-t-[20px] bg-white p-6">
            <div className="mb-4 flex items-center justify-between">
              <span className="text-[14px] font-semibold text-[#6b7871]">
                Refine Indian fleet
              </span>
              <button
                type="button"
                onClick={() => setMobileFilterOpen(false)}
                className="rounded-lg p-1.5 text-[#192e27] hover:bg-[#f0f3ee]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {filterPanelContent}
            <button
              type="button"
              onClick={() => setMobileFilterOpen(false)}
              className="mt-6 h-[46px] w-full rounded-[9px] bg-[#194c3b] text-[14px] font-semibold text-white"
            >
              Show {filteredVehicles.length} rides
            </button>
          </div>
        </div>
      )}

      {/* 24/7 Support Modal */}
      {supportOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#192e27]/45 p-4">
          <div className="w-full max-w-[420px] rounded-[16px] border border-[#dfe5de] bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-[18px] font-semibold text-[#192e27]">
                Roam India Concierge · 24/7
              </h3>
              <button
                type="button"
                onClick={() => setSupportOpen(false)}
                className="rounded-lg p-1 text-[#6b7871] hover:bg-[#f0f3ee]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="mt-2 text-[13px] text-[#6b7871]">
              Need help choosing between an Innova Hycross for a family highway
              trip or a Tata Ace for intra-city shifting?
            </p>
            <div className="mt-4 space-y-2.5 rounded-[12px] bg-[#f6f8f6] p-4 text-[13px]">
              <div className="flex items-center gap-2.5 font-medium text-[#192e27]">
                <PhoneCall className="h-4 w-4 text-[#194c3b]" />
                <span>Pan-India Helpline: 1800-209-7626 (Toll-free)</span>
              </div>
              <p className="text-[12px] text-[#6b7871]">
                WhatsApp Support: +91 80 4123 8890 · support@roam.in
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSupportOpen(false)}
              className="mt-5 h-[42px] w-full rounded-[9px] bg-[#194c3b] text-[13px] font-semibold text-white"
            >
              Got it
            </button>
          </div>
        </div>
      )}

      <VehicleBookingModal
        key={activeVehicle?.id || "closed"}
        vehicle={activeVehicle}
        pickupDate={pickupDate}
        pickupTime={pickupTime}
        returnDate={returnDate}
        returnTime={returnTime}
        onClose={() => setActiveVehicle(null)}
      />

      <MobileClientNav activeTab="explore" />
    </div>
  );
}
