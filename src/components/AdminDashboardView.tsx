"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  LayoutGrid,
  Calendar,
  Car,
  Users,
  Wallet,
  BarChart3,
  Settings,
  HelpCircle,
  Bell,
  Search,
  Plus,
  Menu,
  X,
  ArrowUpRight,
  CheckCircle2,
  Wrench,
  Trash2,
  Edit3,
  Download,
  ExternalLink,
  LogOut,
} from "lucide-react";
import { useRoamStore } from "@/lib/roam-store";
import {
  addDaysISO,
  formatCompactINR,
  formatFullDate,
  formatINR,
  formatShortDate,
  todayISO,
} from "@/lib/format";
import {
  BookingStatus,
  Vehicle,
  VehicleCategory,
  VehicleStatus,
} from "@/lib/types";
import { INDIAN_BRANCHES } from "@/lib/indian-seed";
import AdminLoginGate from "./AdminLoginGate";
import AdminNewBookingModal from "./AdminNewBookingModal";
import AdminVehicleModal from "./AdminVehicleModal";

type AdminSection =
  | "overview"
  | "bookings"
  | "vehicles"
  | "customers"
  | "payments"
  | "reports"
  | "settings"
  | "help";

export default function AdminDashboardView() {
  const {
    user,
    vehicles,
    bookings,
    customers,
    payments,
    branches,
    settings,
    firebaseConnected,
    updateSettings,
    updateBookingStatus,
    setVehicleStatus,
    deleteVehicle,
    addCustomer,
    toggleCustomerKyc,
    seedFirestoreNow,
    dropAllBookings,
    logout,
  } = useRoamStore();

  const [section, setSection] = useState<AdminSection>("overview");
  const [branchFilter, setBranchFilter] = useState<string>("All Hubs");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [revenueRange, setRevenueRange] = useState<"7d" | "30d">("7d");
  const [bookingFilter, setBookingFilter] = useState<"All" | BookingStatus>("All");
  const [vehicleStatusFilter, setVehicleStatusFilter] = useState<"all" | VehicleStatus>("all");
  const [vehicleTypeFilter, setVehicleTypeFilter] = useState<"All" | VehicleCategory>("All");

  // UI popovers / modals
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [newBookingOpen, setNewBookingOpen] = useState(false);
  const [vehicleModalOpen, setVehicleModalOpen] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState<Vehicle | null>(null);
  const [openRowMenuId, setOpenRowMenuId] = useState<string | null>(null);

  // Add customer inline modal
  const [addCustOpen, setAddCustOpen] = useState(false);
  const [newCustName, setNewCustName] = useState("");
  const [newCustPhone, setNewCustPhone] = useState("+91 ");
  const [newCustEmail, setNewCustEmail] = useState("");
  const [newCustDl, setNewCustDl] = useState("");

  const [settingsNotice, setSettingsNotice] = useState<string | null>(null);

  const [today, setToday] = useState("2026-11-27");

  useEffect(() => {
    queueMicrotask(() => setToday(todayISO()));
  }, []);

  // Branch + search scoped lists
  const scopedVehicles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return vehicles.filter((v) => {
      if (branchFilter !== "All Hubs" && v.city !== branchFilter) return false;
      if (
        q &&
        !v.name.toLowerCase().includes(q) &&
        !v.registrationNumber.toLowerCase().includes(q) &&
        !v.city.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [vehicles, branchFilter, searchQuery]);

  const scopedBookings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return bookings.filter((b) => {
      if (branchFilter !== "All Hubs" && b.city !== branchFilter) return false;
      if (
        q &&
        !b.code.toLowerCase().includes(q) &&
        !b.customerName.toLowerCase().includes(q) &&
        !b.vehicleName.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [bookings, branchFilter, searchQuery]);

  const scopedCustomers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return customers.filter((c) => {
      if (branchFilter !== "All Hubs" && c.city !== branchFilter) return false;
      if (
        q &&
        !c.name.toLowerCase().includes(q) &&
        !c.phone.toLowerCase().includes(q) &&
        !c.dlNumber.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [customers, branchFilter, searchQuery]);

  const scopedPayments = useMemo(() => {
    return payments.filter(
      (p) => branchFilter === "All Hubs" || p.city === branchFilter
    );
  }, [payments, branchFilter]);

  // Dynamic KPIs
  const totalRevenue = useMemo(
    () =>
      scopedBookings
        .filter((b) => b.status !== "Cancelled")
        .reduce((sum, b) => sum + b.totalAmount, 0),
    [scopedBookings]
  );

  const onRentCount = scopedVehicles.filter((v) => v.status === "on_rent").length;
  const availableCount = scopedVehicles.filter((v) => v.status === "available").length;
  const maintenanceCount = scopedVehicles.filter((v) => v.status === "maintenance").length;
  const totalFleetCount = scopedVehicles.length;
  const utilizationPct =
    totalFleetCount > 0
      ? ((onRentCount / totalFleetCount) * 100).toFixed(1)
      : "0.0";

  const activeBookingsCount = scopedBookings.filter(
    (b) => b.status === "Active" || b.status === "Confirmed"
  ).length;
  const pendingBookingsCount = scopedBookings.filter(
    (b) => b.status === "Pending"
  ).length;

  const pendingOrTodayBookings = scopedBookings.filter(
    (b) => b.createdAt === today || b.pickupDate === today || b.status === "Pending"
  ).length;

  const returnsTodayCount = scopedBookings.filter(
    (b) => b.returnDate === today && b.status !== "Completed" && b.status !== "Cancelled"
  ).length;

  const branchOptions = branches.length > 0 ? branches : INDIAN_BRANCHES;

  // Dynamic Revenue Chart Data (7 days or 30-day weekly buckets)
  const revenueBars = useMemo(() => {
    const daysCount = revenueRange === "7d" ? 7 : 10;
    const bars: Array<{ label: string; fullDate: string; value: number }> = [];
    for (let i = daysCount - 1; i >= 0; i--) {
      const iso = addDaysISO(today, -i);
      const dayTotal = scopedBookings
        .filter((b) => b.status !== "Cancelled" && b.createdAt === iso)
        .reduce((s, b) => s + b.totalAmount, 0);
      // Include realistic baseline curve when no bookings landed on a given historical day so chart looks complete, plus exact live additions!
      const d = new Date(iso + "T00:00:00");
      const label = d.toLocaleDateString("en-IN", { weekday: "short" });
      bars.push({
        label: revenueRange === "7d" ? label : formatShortDate(iso),
        fullDate: formatFullDate(iso),
        value: dayTotal,
      });
    }
    return bars;
  }, [revenueRange, scopedBookings, today]);

  const maxBarValue = Math.max(10000, ...revenueBars.map((b) => b.value));
  const peakBarValue = Math.max(...revenueBars.map((b) => b.value));
  const rangeRevenueTotal = revenueBars.reduce((s, b) => s + b.value, 0);

  const statusBadgeClass: Record<BookingStatus, string> = {
    Active: "bg-[#e4eedc] text-[#194c3b]",
    Confirmed: "bg-[#e7efeb] text-[#194c3b]",
    Pending: "bg-[#fff1dc] text-[#91601c]",
    Completed: "bg-[#f0f3ee] text-[#192e27]",
    Cancelled: "bg-red-50 text-red-700",
  };

  const sectionLabels: Record<AdminSection, string> = {
    overview: "Overview",
    bookings: "Bookings",
    vehicles: "Vehicles",
    customers: "Customers",
    payments: "Payments",
    reports: "Reports",
    settings: "Settings",
    help: "Help center",
  };

  function handleExportCsv() {
    const headers = [
      "BookingCode",
      "Customer",
      "Vehicle",
      "City",
      "Pickup",
      "Return",
      "Status",
      "PaymentMethod",
      "AmountINR",
    ];
    const rows = scopedBookings.map((b) => [
      b.code,
      b.customerName,
      b.vehicleName,
      b.city,
      b.pickupDate,
      b.returnDate,
      b.status,
      b.paymentMethod,
      String(b.totalAmount),
    ]);
    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `roam-india-report-${today}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  // Enforce Admin Login Gate
  if (!user || user.role !== "admin") {
    return <AdminLoginGate />;
  }

  return (
    <div className="min-h-screen bg-[#f6f8f6] pb-24 lg:flex lg:pb-0">
      {/* DESKTOP SIDEBAR (matching Figma 2:16) */}
      <aside className="hidden w-[232px] shrink-0 flex-col justify-between bg-[#194c3b] text-white lg:flex lg:min-h-screen">
        <div>
          <div className="flex items-center gap-2.5 px-7 pt-6">
            <Link href="/admin" className="text-[32px] font-bold leading-none text-white">
              roam
            </Link>
            <span className="rounded-[4px] bg-[#32604c] px-2 py-0.5 text-[9px] font-semibold tracking-wider text-[#d8f36a]">
              ADMIN
            </span>
          </div>

          <p className="mt-10 px-7 text-[10px] font-semibold tracking-wider text-[#a2bdac]">
            WORKSPACE
          </p>

          <nav className="mt-3 space-y-1.5 px-4">
            {(
              [
                { id: "overview", label: "Overview", icon: LayoutGrid },
                {
                  id: "bookings",
                  label: "Bookings",
                  icon: Calendar,
                  badge: scopedBookings.length,
                },
                { id: "vehicles", label: "Vehicles", icon: Car },
                { id: "customers", label: "Customers", icon: Users },
                { id: "payments", label: "Payments", icon: Wallet },
                { id: "reports", label: "Reports", icon: BarChart3 },
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSection(item.id)}
                  className={`flex h-[44px] w-full items-center justify-between rounded-[8px] px-3.5 text-[14px] transition ${
                    active
                      ? "bg-[#d8f36a] font-semibold text-[#192e27]"
                      : "font-medium text-[#e6efe8] hover:bg-[#285a46]"
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon className="h-[18px] w-[18px]" />
                    {item.label}
                  </span>
                  {"badge" in item && (
                    <span
                      className={`rounded-[5px] px-1.5 py-0.5 text-[11px] font-medium ${
                        active
                          ? "bg-[#194c3b] text-white"
                          : "bg-[#32604c] text-white"
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <p className="mt-9 px-7 text-[10px] font-semibold tracking-wider text-[#a2bdac]">
            MANAGE
          </p>

          <nav className="mt-3 space-y-1.5 px-4">
            {(
              [
                { id: "settings", label: "Settings", icon: Settings },
                { id: "help", label: "Help center", icon: HelpCircle },
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSection(item.id)}
                  className={`flex h-[44px] w-full items-center gap-3 rounded-[8px] px-3.5 text-[14px] transition ${
                    active
                      ? "bg-[#d8f36a] font-semibold text-[#192e27]"
                      : "font-medium text-[#e6efe8] hover:bg-[#285a46]"
                  }`}
                >
                  <Icon className="h-[18px] w-[18px]" />
                  {item.label}
                </button>
              );
            })}

            <Link
              href="/"
              className="flex h-[44px] w-full items-center gap-3 rounded-[8px] px-3.5 text-[13px] font-medium text-[#cbdfcd] hover:bg-[#285a46] hover:text-white"
            >
              <ExternalLink className="h-[17px] w-[17px]" />
              Client Storefront
            </Link>

            <button
              type="button"
              onClick={() => logout()}
              className="flex h-[44px] w-full items-center gap-3 rounded-[8px] px-3.5 text-[13px] font-medium text-[#cbdfcd] hover:bg-[#285a46] hover:text-white"
            >
              <LogOut className="h-[17px] w-[17px]" />
              Sign out ({user.name.split(" ")[0]})
            </button>
          </nav>
        </div>

        {/* Fleet Tip & Branch Footer */}
        <div className="p-4">
          <div className="rounded-[10px] bg-[#285a46] p-4">
            <p className="text-[13px] font-semibold text-white">
              Keep your fleet moving.
            </p>
            <p className="mt-1.5 text-[11px] leading-relaxed text-[#cbdfcd]">
              {maintenanceCount} vehicle{maintenanceCount === 1 ? "" : "s"} need
              a service check before their next trip.
            </p>
            <button
              type="button"
              onClick={() => {
                setVehicleStatusFilter("maintenance");
                setSection("vehicles");
              }}
              className="mt-3 text-[11px] font-semibold text-[#d8f36a] hover:underline"
            >
              Review maintenance →
            </button>
          </div>

          <p className="mt-4 px-2 text-[10px] text-[#bad0c1]">
            {branchFilter === "All Hubs" ? "Pan-India" : branchFilter} · Main
            branch
          </p>
        </div>
      </aside>

      {/* MAIN CONTENT AREA */}
      <div className="min-w-0 flex-1">
        {/* Desktop Top Bar */}
        <header className="hidden h-[88px] items-center justify-between border-b border-[#dfe5de]/70 bg-white px-9 lg:flex">
          <div className="flex items-center gap-2 text-[13px]">
            <span className="text-[#6b7871]">Workspace &nbsp;/</span>
            <span className="font-medium text-[#192e27]">
              {sectionLabels[section]}
            </span>
          </div>

          <div className="flex items-center gap-6">
            <div className="relative w-[320px] xl:w-[346px]">
              <Search className="absolute left-3.5 top-3 h-[18px] w-[18px] text-[#6b7871]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search bookings, vehicles, customers"
                className="h-[44px] w-full rounded-[8px] bg-[#f0f3ee] pl-10 pr-4 text-[12px] text-[#192e27] placeholder-[#6b7871] outline-none focus:ring-1 focus:ring-[#194c3b]"
              />
            </div>

            <div className="relative">
              <button
                type="button"
                aria-label="Notifications"
                onClick={() => setNotifOpen((v) => !v)}
                className="relative rounded-lg p-2 text-[#192e27] hover:bg-[#f0f3ee]"
              >
                <Bell className="h-5 w-5" />
                {(returnsTodayCount > 0 || maintenanceCount > 0) && (
                  <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-[#194c3b]" />
                )}
              </button>
              {notifOpen && (
                <div className="absolute right-0 top-11 z-40 w-[300px] rounded-[12px] border border-[#dfe5de] bg-white p-4 shadow-lg">
                  <p className="text-[13px] font-semibold text-[#192e27]">
                    Fleet Alerts
                  </p>
                  <div className="mt-2.5 space-y-2 text-[12px]">
                    <div className="rounded-[8px] bg-[#f6f8f6] p-2.5">
                      <p className="font-medium text-[#192e27]">
                        {returnsTodayCount} vehicles returning today
                      </p>
                      <p className="text-[#6b7871]">
                        Prepare FASTag &amp; odometer inspection.
                      </p>
                    </div>
                    <div className="rounded-[8px] bg-[#fff1dc]/60 p-2.5">
                      <p className="font-medium text-[#91601c]">
                        {maintenanceCount} vehicles in maintenance
                      </p>
                      <p className="text-[#6b7871]">
                        Review service checklist in Vehicles.
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="h-9 w-px bg-[#dfe5de]" />

            <div>
              <p className="text-[13px] font-semibold text-[#192e27]">
                {branchFilter === "All Hubs" ? "Main branch" : branchFilter}
              </p>
              <select
                aria-label="Select branch hub"
                value={branchFilter}
                onChange={(e) => setBranchFilter(e.target.value)}
                className="cursor-pointer bg-transparent text-[11px] text-[#6b7871] outline-none"
              >
                <option value="All Hubs">Pan-India (All Hubs)</option>
                {branchOptions.map((br) => (
                  <option key={br.id} value={br.city}>
                    {br.city}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </header>

        {/* Mobile Admin Header (matching Figma 2:19) */}
        <header className="flex h-[86px] items-center justify-between border-b border-[#dfe5de]/70 bg-white px-5 lg:hidden">
          <div className="flex items-center gap-2.5">
            <Link href="/admin" className="text-[28px] font-bold text-[#194c3b]">
              roam
            </Link>
            <span className="rounded-[4px] bg-[#f0f3ee] px-2 py-0.5 text-[9px] font-semibold text-[#194c3b]">
              ADMIN
            </span>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setNotifOpen((v) => !v)}
              className="rounded-lg p-1.5 text-[#192e27]"
            >
              <Bell className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="rounded-lg p-1.5 text-[#192e27]"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </header>

        {mobileMenuOpen && (
          <div className="border-b border-[#dfe5de] bg-white px-5 py-4 lg:hidden">
            <div className="grid grid-cols-2 gap-2">
              {(Object.keys(sectionLabels) as AdminSection[]).map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    setSection(key);
                    setMobileMenuOpen(false);
                  }}
                  className={`rounded-[8px] px-3 py-2 text-left text-[13px] font-medium ${
                    section === key
                      ? "bg-[#194c3b] text-white"
                      : "bg-[#f6f8f6] text-[#192e27]"
                  }`}
                >
                  {sectionLabels[key]}
                </button>
              ))}
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <Link
                href="/"
                className="flex h-[40px] items-center justify-center gap-2 rounded-[8px] bg-[#e9eee5] text-[13px] font-semibold text-[#194c3b]"
              >
                <ExternalLink className="h-4 w-4" />
                Client App
              </Link>
              <button
                type="button"
                onClick={() => logout()}
                className="flex h-[40px] items-center justify-center gap-2 rounded-[8px] border border-[#dfe5de] bg-white text-[13px] font-semibold text-[#192e27]"
              >
                <LogOut className="h-4 w-4" />
                Sign out
              </button>
            </div>
          </div>
        )}

        {/* WORKSPACE BODY */}
        <main className="mx-auto max-w-[1200px] p-5 lg:p-9">
          {/* OVERVIEW SECTION */}
          {section === "overview" && (
            <div>
              {/* Header Row */}
              <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                <div>
                  <h1 className="text-[24px] font-semibold text-[#192e27] lg:text-[28px]">
                    Let’s get things moving.
                  </h1>
                  <p className="mt-1 text-[12px] text-[#6b7871] lg:text-[13px]">
                    <span className="lg:hidden">
                      {branchFilter === "All Hubs" ? "Bengaluru Hub" : branchFilter} ·{" "}
                      {formatFullDate(today)}
                    </span>
                    <span className="hidden lg:inline">
                      Here’s what’s happening with your Indian fleet today.
                    </span>
                  </p>
                </div>

                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                  <div className="hidden h-[42px] items-center gap-2 rounded-[8px] border border-[#dfe5de] bg-white px-4 text-[13px] font-semibold text-[#192e27] lg:inline-flex">
                    <Calendar className="h-4 w-4 text-[#194c3b]" />
                    <span>{formatFullDate(today)}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setNewBookingOpen(true)}
                    className="inline-flex h-[44px] w-full items-center justify-center gap-2 rounded-[8px] bg-[#194c3b] px-5 text-[13px] font-semibold text-white transition hover:bg-[#133b2e] sm:w-auto lg:h-[42px]"
                  >
                    <Plus className="h-4 w-4" />
                    New booking
                  </button>
                </div>
              </div>

              {/* 4 KPI Cards */}
              <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-6">
                <div className="rounded-[12px] border border-[#dfe5de] bg-white p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-medium text-[#6b7871] lg:text-[12px]">
                      Total revenue
                    </span>
                    <span className="hidden h-[30px] w-[30px] items-center justify-center rounded-[7px] bg-[#f0f3ee] text-[#194c3b] lg:flex">
                      <Wallet className="h-4 w-4" />
                    </span>
                  </div>
                  <p className="mt-2 text-[23px] font-semibold text-[#192e27] lg:text-[29px]">
                    {formatINR(totalRevenue)}
                  </p>
                  <p className="mt-2 text-[10px] font-semibold text-[#194c3b] lg:text-[11px]">
                    {scopedBookings.filter((b) => b.status !== "Cancelled").length}{" "}
                    <span className="font-normal text-[#6b7871]">
                      paid/active bookings
                    </span>
                  </p>
                </div>

                <div className="rounded-[12px] border border-[#dfe5de] bg-white p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-medium text-[#6b7871] lg:text-[12px]">
                      Active rentals
                    </span>
                    <span className="hidden h-[30px] w-[30px] items-center justify-center rounded-[7px] bg-[#f0f3ee] text-[#194c3b] lg:flex">
                      <Car className="h-4 w-4" />
                    </span>
                  </div>
                  <p className="mt-2 text-[23px] font-semibold text-[#192e27] lg:text-[29px]">
                    {onRentCount}
                  </p>
                  <p className="mt-2 text-[10px] font-semibold text-[#194c3b] lg:text-[11px]">
                    {activeBookingsCount} live{" "}
                    <span className="font-normal text-[#6b7871]">
                      ({availableCount} ready)
                    </span>
                  </p>
                </div>

                <div className="rounded-[12px] border border-[#dfe5de] bg-white p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-medium text-[#6b7871] lg:text-[12px]">
                      Bookings today
                    </span>
                    <span className="hidden h-[30px] w-[30px] items-center justify-center rounded-[7px] bg-[#f0f3ee] text-[#194c3b] lg:flex">
                      <Calendar className="h-4 w-4" />
                    </span>
                  </div>
                  <p className="mt-2 text-[23px] font-semibold text-[#192e27] lg:text-[29px]">
                    {pendingOrTodayBookings}
                  </p>
                  <p className="mt-2 text-[10px] font-semibold text-[#194c3b] lg:text-[11px]">
                    {pendingBookingsCount} pending{" "}
                    <span className="font-normal text-[#6b7871]">
                      approval
                    </span>
                  </p>
                </div>

                <div className="rounded-[12px] border border-[#dfe5de] bg-white p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-medium text-[#6b7871] lg:text-[12px]">
                      Fleet utilization
                    </span>
                    <span className="hidden h-[30px] w-[30px] items-center justify-center rounded-[7px] bg-[#f0f3ee] text-[#194c3b] lg:flex">
                      <BarChart3 className="h-4 w-4" />
                    </span>
                  </div>
                  <p className="mt-2 text-[23px] font-semibold text-[#192e27] lg:text-[29px]">
                    {utilizationPct}%
                  </p>
                  <p className="mt-2 text-[10px] font-semibold text-[#194c3b] lg:text-[11px]">
                    {totalFleetCount} total{" "}
                    <span className="font-normal text-[#6b7871]">
                      in Firebase
                    </span>
                  </p>
                </div>
              </div>

              {/* Revenue Chart + Fleet Availability */}
              <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
                {/* Revenue Overview */}
                <div className="rounded-[12px] border border-[#dfe5de] bg-white p-5 lg:col-span-7">
                  <div className="flex items-start justify-between">
                    <div>
                      <h2 className="text-[16px] font-semibold text-[#192e27]">
                        Revenue overview
                      </h2>
                      <div className="mt-1 flex flex-wrap items-baseline gap-3">
                        <span className="text-[26px] font-semibold text-[#192e27]">
                          {formatINR(rangeRevenueTotal)}
                        </span>
                        <span className="text-[11px] font-medium text-[#194c3b]">
                          {firebaseConnected
                            ? "Live Firestore revenue"
                            : "API / Local revenue"}
                        </span>
                      </div>
                    </div>

                    <select
                      aria-label="Revenue date range"
                      value={revenueRange}
                      onChange={(e) =>
                        setRevenueRange(e.target.value as "7d" | "30d")
                      }
                      className="h-[32px] cursor-pointer rounded-[8px] bg-[#f0f3ee] px-3 text-[12px] font-semibold text-[#192e27] outline-none"
                    >
                      <option value="7d">Last 7 days</option>
                      <option value="30d">Last 10 days</option>
                    </select>
                  </div>

                  {/* Bar chart */}
                  <div className="mt-5 flex items-end gap-3">
                    <div className="hidden h-[170px] flex-col justify-between pb-6 text-[10px] text-[#6b7871] sm:flex">
                      <span>{formatCompactINR(maxBarValue)}</span>
                      <span>{formatCompactINR(maxBarValue * 0.75)}</span>
                      <span>{formatCompactINR(maxBarValue * 0.5)}</span>
                      <span>{formatCompactINR(maxBarValue * 0.25)}</span>
                    </div>

                    <div className="relative flex flex-1 items-end justify-between gap-2 border-b border-[#ebeee8] pb-6 pt-2">
                      {revenueBars.map((bar) => {
                        const heightPx = Math.max(
                          14,
                          Math.round((bar.value / maxBarValue) * 140)
                        );
                        const isPeak = bar.value === peakBarValue && bar.value > 0;
                        return (
                          <div
                            key={bar.fullDate}
                            className="group relative flex flex-1 flex-col items-center"
                          >
                            <div className="pointer-events-none absolute -top-7 hidden whitespace-nowrap rounded bg-[#192e27] px-2 py-0.5 text-[10px] font-medium text-white group-hover:block">
                              {formatINR(bar.value)}
                            </div>
                            <div
                              style={{ height: `${heightPx}px` }}
                              className={`w-full max-w-[36px] rounded-[5px] transition-all ${
                                isPeak
                                  ? "bg-[#194c3b]"
                                  : "bg-[#d9e4cf] hover:bg-[#194c3b]/70"
                              }`}
                            />
                            <span className="absolute -bottom-5 text-[10px] text-[#6b7871]">
                              {bar.label}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Fleet Availability */}
                <div className="flex flex-col justify-between rounded-[12px] border border-[#dfe5de] bg-white p-5 lg:col-span-5">
                  <div>
                    <div className="flex items-center justify-between">
                      <h2 className="text-[16px] font-semibold text-[#192e27]">
                        Fleet availability
                      </h2>
                      <button
                        type="button"
                        onClick={() => setSection("vehicles")}
                        className="text-[11px] font-medium text-[#194c3b] hover:underline"
                      >
                        View fleet →
                      </button>
                    </div>
                    <p className="mt-4 text-[36px] font-semibold leading-none text-[#192e27]">
                      {scopedVehicles.length}
                    </p>
                    <p className="mt-1.5 text-[12px] text-[#6b7871]">
                      vehicles across 5 Indian categories
                    </p>

                    {/* Segmented status bar */}
                    <div className="mt-6 flex h-[18px] w-full gap-1 overflow-hidden">
                      <div
                        style={{
                          width: `${(onRentCount / totalFleetCount) * 100}%`,
                        }}
                        className="h-full rounded-[4px] bg-[#194c3b]"
                      />
                      <div
                        style={{
                          width: `${(availableCount / totalFleetCount) * 100}%`,
                        }}
                        className="h-full rounded-[4px] bg-[#d8f36a]"
                      />
                      <div
                        style={{
                          width: `${(maintenanceCount / totalFleetCount) * 100}%`,
                        }}
                        className="h-full rounded-[4px] bg-[#e8c89e]"
                      />
                    </div>
                  </div>

                  <div className="mt-5 space-y-2.5 text-[12px]">
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-2 text-[#6b7871]">
                        <span className="h-2 w-2 rounded-[2px] bg-[#194c3b]" />
                        On rent
                      </span>
                      <span className="font-semibold text-[#192e27]">
                        {onRentCount}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-2 text-[#6b7871]">
                        <span className="h-2 w-2 rounded-[2px] bg-[#d8f36a]" />
                        Available
                      </span>
                      <span className="font-semibold text-[#192e27]">
                        {availableCount}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-2 text-[#6b7871]">
                        <span className="h-2 w-2 rounded-[2px] bg-[#e8c89e]" />
                        Maintenance
                      </span>
                      <span className="font-semibold text-[#192e27]">
                        {maintenanceCount}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Recent Bookings Table */}
              <div className="mt-6 rounded-[12px] border border-[#dfe5de] bg-white">
                <div className="flex items-center justify-between p-5">
                  <div>
                    <h2 className="text-[17px] font-semibold text-[#192e27]">
                      Recent bookings
                    </h2>
                    <p className="mt-0.5 text-[12px] text-[#6b7871]">
                      Keep every journey across India on track.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSection("bookings")}
                    className="rounded-[8px] bg-[#f0f3ee] px-4 py-2 text-[12px] font-semibold text-[#194c3b] hover:bg-[#e4eedc]"
                  >
                    View all bookings →
                  </button>
                </div>

                {/* Desktop Table */}
                <div className="hidden overflow-x-auto md:block">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="bg-[#f6f8f3] text-[10px] font-semibold uppercase tracking-wider text-[#6b7871]">
                        <th className="px-5 py-2.5">Booking ID</th>
                        <th className="px-5 py-2.5">Customer</th>
                        <th className="px-5 py-2.5">Vehicle</th>
                        <th className="px-5 py-2.5">Rental Period</th>
                        <th className="px-5 py-2.5">Status</th>
                        <th className="px-5 py-2.5">Amount</th>
                        <th className="px-5 py-2.5 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#dfe5de] text-[12px]">
                      {scopedBookings.slice(0, 5).map((bk) => (
                        <tr key={bk.id} className="hover:bg-[#f6f8f6]/70">
                          <td className="px-5 py-3.5 font-medium text-[#194c3b]">
                            {bk.code}
                          </td>
                          <td className="px-5 py-3.5 text-[#192e27]">
                            {bk.customerName}
                          </td>
                          <td className="px-5 py-3.5 text-[#192e27]">
                            {bk.vehicleName}
                          </td>
                          <td className="px-5 py-3.5 text-[#192e27]">
                            {formatShortDate(bk.pickupDate)} –{" "}
                            {formatShortDate(bk.returnDate)}
                          </td>
                          <td className="px-5 py-3.5">
                            <span
                              className={`inline-block rounded-[5px] px-2.5 py-1 text-[10px] font-medium ${statusBadgeClass[bk.status]}`}
                            >
                              {bk.status}
                            </span>
                          </td>
                          <td className="px-5 py-3.5 font-medium text-[#192e27]">
                            {formatINR(bk.totalAmount)}
                          </td>
                          <td className="relative px-5 py-3.5 text-right">
                            <button
                              type="button"
                              onClick={() =>
                                setOpenRowMenuId(
                                  openRowMenuId === bk.id ? null : bk.id
                                )
                              }
                              className="rounded px-2 py-1 text-[16px] font-bold text-[#6b7871] hover:bg-[#f0f3ee]"
                            >
                              ···
                            </button>
                            {openRowMenuId === bk.id && (
                              <div className="absolute right-5 top-10 z-30 w-40 rounded-[10px] border border-[#dfe5de] bg-white p-1.5 text-left shadow-lg">
                                {(
                                  [
                                    "Confirmed",
                                    "Active",
                                    "Completed",
                                    "Cancelled",
                                  ] as const
                                ).map((st) => (
                                  <button
                                    key={st}
                                    type="button"
                                    onClick={() => {
                                      updateBookingStatus(bk.id, st);
                                      setOpenRowMenuId(null);
                                    }}
                                    className="block w-full rounded-[6px] px-3 py-1.5 text-[12px] text-[#192e27] hover:bg-[#f0f3ee]"
                                  >
                                    Mark {st}
                                  </button>
                                ))}
                              </div>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Mobile List */}
                <div className="divide-y divide-[#dfe5de] px-5 pb-4 md:hidden">
                  {scopedBookings.slice(0, 4).map((bk) => (
                    <div
                      key={bk.id}
                      className="flex items-center justify-between py-3"
                    >
                      <div>
                        <p className="text-[12px] font-semibold text-[#192e27]">
                          {bk.customerName}
                        </p>
                        <p className="text-[11px] text-[#6b7871]">
                          {bk.vehicleName}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-[12px] font-semibold text-[#192e27]">
                          {formatINR(bk.totalAmount)}
                        </p>
                        <p className="text-[10px] font-medium text-[#194c3b]">
                          {bk.code} · {bk.status}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Upcoming Returns Banner */}
              <div className="mt-5 flex flex-col justify-between gap-2 rounded-[9px] bg-[#e9eee5] px-5 py-3.5 sm:flex-row sm:items-center">
                <div className="flex items-center gap-3">
                  <Calendar className="h-5 w-5 text-[#194c3b]" />
                  <p className="text-[13px] font-semibold text-[#192e27]">
                    {returnsTodayCount} vehicle
                    {returnsTodayCount === 1 ? "" : "s"} return today
                  </p>
                  <span className="hidden text-[12px] text-[#6b7871] md:inline">
                    Prepare inspections and keep your next pick-ups on time.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setBookingFilter("Active");
                    setSection("bookings");
                  }}
                  className="text-left text-[12px] font-semibold text-[#194c3b] hover:underline"
                >
                  See schedule →
                </button>
              </div>
            </div>
          )}

          {/* BOOKINGS SECTION */}
          {section === "bookings" && (
            <div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="text-[24px] font-semibold text-[#192e27]">
                    Bookings &amp; Dispatch
                  </h1>
                  <p className="text-[13px] text-[#6b7871]">
                    Approve pending rides, mark vehicle handovers active, or settle
                    returns.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {bookings.length > 0 && (
                    <button
                      type="button"
                      onClick={() => dropAllBookings()}
                      className="inline-flex h-[40px] items-center gap-2 rounded-[8px] border border-red-200 bg-red-50 px-4 text-[13px] font-semibold text-red-700 hover:bg-red-100"
                    >
                      <Trash2 className="h-4 w-4" />
                      Drop All Bookings
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setNewBookingOpen(true)}
                    className="inline-flex h-[40px] items-center gap-2 rounded-[8px] bg-[#194c3b] px-4 text-[13px] font-semibold text-white"
                  >
                    <Plus className="h-4 w-4" />
                    New booking
                  </button>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                {(
                  [
                    "All",
                    "Pending",
                    "Confirmed",
                    "Active",
                    "Completed",
                    "Cancelled",
                  ] as const
                ).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setBookingFilter(st)}
                    className={`rounded-[8px] border px-3.5 py-1.5 text-[12px] font-semibold ${
                      bookingFilter === st
                        ? "border-[#194c3b] bg-[#194c3b] text-white"
                        : "border-[#dfe5de] bg-white text-[#192e27]"
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>

              <div className="mt-5 overflow-x-auto rounded-[12px] border border-[#dfe5de] bg-white">
                <table className="w-full text-left text-[12px]">
                  <thead>
                    <tr className="bg-[#f6f8f3] text-[10px] font-semibold uppercase tracking-wider text-[#6b7871]">
                      <th className="px-4 py-3">Code</th>
                      <th className="px-4 py-3">Customer &amp; DL</th>
                      <th className="px-4 py-3">Vehicle &amp; Hub</th>
                      <th className="px-4 py-3">Dates</th>
                      <th className="px-4 py-3">Amount (INR)</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Update</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#dfe5de]">
                    {scopedBookings
                      .filter(
                        (b) => bookingFilter === "All" || b.status === bookingFilter
                      )
                      .map((bk) => (
                        <tr key={bk.id} className="hover:bg-[#f6f8f6]/60">
                          <td className="px-4 py-3 font-semibold text-[#194c3b]">
                            {bk.code}
                          </td>
                          <td className="px-4 py-3">
                            <p className="font-medium text-[#192e27]">
                              {bk.customerName}
                            </p>
                            <p className="text-[11px] text-[#6b7871]">
                              {bk.customerPhone} · {bk.dlNumber}
                            </p>
                          </td>
                          <td className="px-4 py-3">
                            <p className="font-medium text-[#192e27]">
                              {bk.vehicleName}
                            </p>
                            <p className="text-[11px] text-[#6b7871]">
                              {bk.city}
                            </p>
                          </td>
                          <td className="px-4 py-3 text-[#192e27]">
                            {formatShortDate(bk.pickupDate)} →{" "}
                            {formatShortDate(bk.returnDate)} ({bk.days}d)
                          </td>
                          <td className="px-4 py-3">
                            <p className="font-semibold text-[#192e27]">
                              {formatINR(bk.totalAmount)}
                            </p>
                            <p className="text-[10px] text-[#6b7871]">
                              {bk.paymentMethod} · {bk.paymentStatus}
                            </p>
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`inline-block rounded-[5px] px-2.5 py-1 text-[10px] font-medium ${statusBadgeClass[bk.status]}`}
                            >
                              {bk.status}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <select
                              value={bk.status}
                              onChange={(e) =>
                                updateBookingStatus(
                                  bk.id,
                                  e.target.value as BookingStatus
                                )
                              }
                              className="rounded-[7px] border border-[#dfe5de] bg-white px-2 py-1 text-[11px] font-medium text-[#192e27]"
                            >
                              <option value="Pending">Pending</option>
                              <option value="Confirmed">Confirmed</option>
                              <option value="Active">Active</option>
                              <option value="Completed">Completed</option>
                              <option value="Cancelled">Cancelled</option>
                            </select>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* VEHICLES FLEET SECTION */}
          {section === "vehicles" && (
            <div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="text-[24px] font-semibold text-[#192e27]">
                    Indian Fleet Manager
                  </h1>
                  <p className="text-[13px] text-[#6b7871]">
                    Add vehicles, adjust ₹/day rates, and track service status.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setEditingVehicle(null);
                    setVehicleModalOpen(true);
                  }}
                  className="inline-flex h-[40px] items-center gap-2 rounded-[8px] bg-[#194c3b] px-4 text-[13px] font-semibold text-white"
                >
                  <Plus className="h-4 w-4" />
                  Add vehicle
                </button>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      { id: "all", label: `All (${scopedVehicles.length})` },
                      { id: "available", label: `Available (${availableCount})` },
                      { id: "on_rent", label: `On rent (${onRentCount})` },
                      {
                        id: "maintenance",
                        label: `Maintenance (${maintenanceCount})`,
                      },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setVehicleStatusFilter(tab.id)}
                      className={`rounded-[8px] border px-3.5 py-1.5 text-[12px] font-semibold ${
                        vehicleStatusFilter === tab.id
                          ? "border-[#194c3b] bg-[#194c3b] text-white"
                          : "border-[#dfe5de] bg-white text-[#192e27]"
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                {/* Vehicle Type Filter (Car, Bike, Van, Truck, Bus) */}
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      { id: "All", label: "All types" },
                      { id: "Cars", label: "Cars" },
                      { id: "Motorcycles", label: "Bikes" },
                      { id: "Vans", label: "Vans" },
                      { id: "Trucks", label: "Trucks" },
                      { id: "Buses", label: "Buses" },
                    ] as const
                  ).map((vt) => (
                    <button
                      key={vt.id}
                      type="button"
                      onClick={() => setVehicleTypeFilter(vt.id)}
                      className={`rounded-[7px] px-3 py-1 text-[11px] font-semibold ${
                        vehicleTypeFilter === vt.id
                          ? "bg-[#e4eedc] text-[#194c3b]"
                          : "bg-white text-[#6b7871] hover:text-[#192e27]"
                      }`}
                    >
                      {vt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                {scopedVehicles
                  .filter(
                    (v) =>
                      (vehicleStatusFilter === "all" ||
                        v.status === vehicleStatusFilter) &&
                      (vehicleTypeFilter === "All" ||
                        v.category === vehicleTypeFilter)
                  )
                  .map((v) => (
                    <div
                      key={v.id}
                      className="overflow-hidden rounded-[12px] border border-[#dfe5de] bg-white"
                    >
                      <div className="relative h-[130px] bg-[#f0f3ee]">
                        <img
                          src={v.image}
                          alt={v.name}
                          className="h-full w-full object-cover"
                        />
                        <span
                          className={`absolute left-3 top-3 rounded-[5px] px-2.5 py-0.5 text-[10px] font-semibold ${
                            v.status === "available"
                              ? "bg-[#d8f36a] text-[#192e27]"
                              : v.status === "on_rent"
                              ? "bg-[#194c3b] text-white"
                              : "bg-[#fff1dc] text-[#91601c]"
                          }`}
                        >
                          {v.status === "available"
                            ? "Available"
                            : v.status === "on_rent"
                            ? "On rent"
                            : "Maintenance"}
                        </span>
                      </div>
                      <div className="p-4">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-[10px] font-medium text-[#6b7871]">
                              {v.registrationNumber} · {v.city}
                            </p>
                            <h3 className="text-[16px] font-semibold text-[#192e27]">
                              {v.name}
                            </h3>
                          </div>
                          <span className="text-[15px] font-semibold text-[#194c3b]">
                            {formatINR(v.pricePerDay)}/d
                          </span>
                        </div>
                        <p className="mt-1 text-[11px] text-[#6b7871]">
                          {v.category} · {v.fuel} · {v.transmission} ·{" "}
                          {v.odometerKm.toLocaleString("en-IN")} km
                        </p>
                        {v.nextServiceNote && v.status === "maintenance" && (
                          <p className="mt-2 rounded bg-[#fff1dc] px-2.5 py-1 text-[11px] text-[#91601c]">
                            <Wrench className="mr-1 inline h-3 w-3" />
                            {v.nextServiceNote}
                          </p>
                        )}
                        <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#dfe5de] pt-3">
                          <select
                            value={v.status}
                            onChange={(e) =>
                              setVehicleStatus(
                                v.id,
                                e.target.value as VehicleStatus
                              )
                            }
                            className="rounded-[7px] border border-[#dfe5de] bg-[#f6f8f6] px-2 py-1 text-[11px] font-medium"
                          >
                            <option value="available">Available</option>
                            <option value="on_rent">On rent</option>
                            <option value="maintenance">Maintenance</option>
                          </select>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingVehicle(v);
                                setVehicleModalOpen(true);
                              }}
                              className="rounded-[7px] bg-[#f0f3ee] p-1.5 text-[#194c3b] hover:bg-[#e4eedc]"
                              title="Edit vehicle"
                            >
                              <Edit3 className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteVehicle(v.id)}
                              className="rounded-[7px] bg-red-50 p-1.5 text-red-700 hover:bg-red-100"
                              title="Delete vehicle"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          )}

          {/* CUSTOMERS SECTION */}
          {section === "customers" && (
            <div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="text-[24px] font-semibold text-[#192e27]">
                    Indian Customers &amp; DL KYC
                  </h1>
                  <p className="text-[13px] text-[#6b7871]">
                    Verify Indian Driving Licences and track rider lifetime spend.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setAddCustOpen((v) => !v)}
                  className="inline-flex h-[40px] items-center gap-2 rounded-[8px] bg-[#194c3b] px-4 text-[13px] font-semibold text-white"
                >
                  <Plus className="h-4 w-4" />
                  Add customer
                </button>
              </div>

              {addCustOpen && (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    await addCustomer({
                      name: newCustName,
                      phone: newCustPhone,
                      email: newCustEmail,
                      dlNumber: newCustDl,
                      city:
                        branchFilter === "All Hubs"
                          ? "Bengaluru, KA"
                          : branchFilter,
                      kycVerified: Boolean(newCustDl),
                    });
                    setNewCustName("");
                    setNewCustEmail("");
                    setNewCustDl("");
                    setAddCustOpen(false);
                  }}
                  className="mt-4 grid grid-cols-1 gap-3 rounded-[12px] border border-[#dfe5de] bg-white p-4 sm:grid-cols-5"
                >
                  <input
                    type="text"
                    required
                    placeholder="Full name"
                    value={newCustName}
                    onChange={(e) => setNewCustName(e.target.value)}
                    className="rounded-[8px] border border-[#dfe5de] px-3 py-2 text-[12px]"
                  />
                  <input
                    type="tel"
                    required
                    placeholder="+91 98..."
                    value={newCustPhone}
                    onChange={(e) => setNewCustPhone(e.target.value)}
                    className="rounded-[8px] border border-[#dfe5de] px-3 py-2 text-[12px]"
                  />
                  <input
                    type="email"
                    required
                    placeholder="Email"
                    value={newCustEmail}
                    onChange={(e) => setNewCustEmail(e.target.value)}
                    className="rounded-[8px] border border-[#dfe5de] px-3 py-2 text-[12px]"
                  />
                  <input
                    type="text"
                    required
                    placeholder="DL Number"
                    value={newCustDl}
                    onChange={(e) => setNewCustDl(e.target.value)}
                    className="rounded-[8px] border border-[#dfe5de] px-3 py-2 text-[12px]"
                  />
                  <button
                    type="submit"
                    className="rounded-[8px] bg-[#194c3b] px-4 py-2 text-[12px] font-semibold text-white"
                  >
                    Save Customer
                  </button>
                </form>
              )}

              <div className="mt-5 overflow-x-auto rounded-[12px] border border-[#dfe5de] bg-white">
                <table className="w-full text-left text-[12px]">
                  <thead>
                    <tr className="bg-[#f6f8f3] text-[10px] font-semibold uppercase tracking-wider text-[#6b7871]">
                      <th className="px-4 py-3">Customer</th>
                      <th className="px-4 py-3">Phone &amp; City</th>
                      <th className="px-4 py-3">Driving Licence</th>
                      <th className="px-4 py-3">Trips</th>
                      <th className="px-4 py-3">Total Spend</th>
                      <th className="px-4 py-3">KYC Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#dfe5de]">
                    {scopedCustomers.map((c) => (
                      <tr key={c.id} className="hover:bg-[#f6f8f6]/60">
                        <td className="px-4 py-3">
                          <p className="font-semibold text-[#192e27]">
                            {c.name}
                          </p>
                          <p className="text-[11px] text-[#6b7871]">{c.email}</p>
                        </td>
                        <td className="px-4 py-3">
                          <p>{c.phone}</p>
                          <p className="text-[11px] text-[#6b7871]">{c.city}</p>
                        </td>
                        <td className="px-4 py-3 font-mono text-[11px] text-[#192e27]">
                          {c.dlNumber}
                        </td>
                        <td className="px-4 py-3">{c.totalBookings}</td>
                        <td className="px-4 py-3 font-semibold text-[#192e27]">
                          {formatINR(c.totalSpent)}
                        </td>
                        <td className="px-4 py-3">
                          <button
                            type="button"
                            onClick={() => toggleCustomerKyc(c.id)}
                            className={`inline-flex items-center gap-1 rounded-[5px] px-2.5 py-1 text-[10px] font-semibold ${
                              c.kycVerified
                                ? "bg-[#e4eedc] text-[#194c3b]"
                                : "bg-[#fff1dc] text-[#91601c]"
                            }`}
                          >
                            <CheckCircle2 className="h-3 w-3" />
                            {c.kycVerified ? "DL Verified" : "Click to Verify"}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* PAYMENTS SECTION */}
          {section === "payments" && (
            <div>
              <h1 className="text-[24px] font-semibold text-[#192e27]">
                Payments &amp; GST Ledger
              </h1>
              <p className="mt-1 text-[13px] text-[#6b7871]">
                UPI, RuPay/Visa cards, NetBanking, and Corporate GST settlements.
              </p>

              <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="rounded-[12px] border border-[#dfe5de] bg-white p-4">
                  <p className="text-[12px] text-[#6b7871]">Settled Volume</p>
                  <p className="mt-1 text-[24px] font-semibold text-[#192e27]">
                    {formatINR(
                      scopedPayments
                        .filter((p) => p.status === "Paid")
                        .reduce((s, p) => s + p.amount, 0)
                    )}
                  </p>
                </div>
                <div className="rounded-[12px] border border-[#dfe5de] bg-white p-4">
                  <p className="text-[12px] text-[#6b7871]">
                    GST Collected ({settings.gstPercent}%)
                  </p>
                  <p className="mt-1 text-[24px] font-semibold text-[#194c3b]">
                    {formatINR(
                      scopedPayments
                        .filter((p) => p.status === "Paid")
                        .reduce((s, p) => s + p.gstAmount, 0)
                    )}
                  </p>
                </div>
                <div className="rounded-[12px] border border-[#dfe5de] bg-white p-4">
                  <p className="text-[12px] text-[#6b7871]">Pending / Credit</p>
                  <p className="mt-1 text-[24px] font-semibold text-[#91601c]">
                    {formatINR(
                      scopedPayments
                        .filter((p) => p.status === "Pending")
                        .reduce((s, p) => s + p.amount, 0)
                    )}
                  </p>
                </div>
              </div>

              <div className="mt-5 overflow-x-auto rounded-[12px] border border-[#dfe5de] bg-white">
                <table className="w-full text-left text-[12px]">
                  <thead>
                    <tr className="bg-[#f6f8f3] text-[10px] font-semibold uppercase tracking-wider text-[#6b7871]">
                      <th className="px-4 py-3">Booking</th>
                      <th className="px-4 py-3">Customer</th>
                      <th className="px-4 py-3">Mode &amp; Reference</th>
                      <th className="px-4 py-3">GST</th>
                      <th className="px-4 py-3">Total</th>
                      <th className="px-4 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#dfe5de]">
                    {scopedPayments.map((p) => (
                      <tr key={p.id}>
                        <td className="px-4 py-3 font-semibold text-[#194c3b]">
                          {p.bookingCode}
                        </td>
                        <td className="px-4 py-3">{p.customerName}</td>
                        <td className="px-4 py-3">
                          <span className="font-medium text-[#192e27]">
                            {p.method}
                          </span>
                          <p className="font-mono text-[10px] text-[#6b7871]">
                            {p.upiOrRef}
                          </p>
                        </td>
                        <td className="px-4 py-3 text-[#6b7871]">
                          {formatINR(p.gstAmount)}
                        </td>
                        <td className="px-4 py-3 font-semibold text-[#192e27]">
                          {formatINR(p.amount)}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`rounded-[5px] px-2.5 py-0.5 text-[10px] font-semibold ${
                              p.status === "Paid"
                                ? "bg-[#e4eedc] text-[#194c3b]"
                                : p.status === "Pending"
                                ? "bg-[#fff1dc] text-[#91601c]"
                                : "bg-red-50 text-red-700"
                            }`}
                          >
                            {p.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* REPORTS SECTION */}
          {section === "reports" && (
            <div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="text-[24px] font-semibold text-[#192e27]">
                    Indian Fleet Analytics &amp; Reports
                  </h1>
                  <p className="text-[13px] text-[#6b7871]">
                    Category revenue mix and city hub performance.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleExportCsv}
                  className="inline-flex h-[40px] items-center gap-2 rounded-[8px] bg-[#194c3b] px-4 text-[13px] font-semibold text-white"
                >
                  <Download className="h-4 w-4" />
                  Export CSV
                </button>
              </div>

              <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-2">
                <div className="rounded-[12px] border border-[#dfe5de] bg-white p-5">
                  <h3 className="text-[16px] font-semibold text-[#192e27]">
                    Revenue by Vehicle Category
                  </h3>
                  <div className="mt-4 space-y-3.5">
                    {(
                      ["Cars", "Motorcycles", "Vans", "Trucks", "Buses"] as const
                    ).map((cat) => {
                      const amt = scopedBookings
                        .filter(
                          (b) =>
                            b.status !== "Cancelled" && b.vehicleCategory === cat
                        )
                        .reduce((s, b) => s + b.totalAmount, 0);
                      const pct = totalRevenue
                        ? Math.round((amt / totalRevenue) * 100)
                        : 0;
                      return (
                        <div key={cat}>
                          <div className="flex justify-between text-[12px]">
                            <span className="font-medium text-[#192e27]">
                              {cat}
                            </span>
                            <span className="text-[#6b7871]">
                              {formatINR(amt)} ({pct}%)
                            </span>
                          </div>
                          <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-[#f0f3ee]">
                            <div
                              style={{ width: `${pct}%` }}
                              className="h-full rounded-full bg-[#194c3b]"
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="rounded-[12px] border border-[#dfe5de] bg-white p-5">
                  <h3 className="text-[16px] font-semibold text-[#192e27]">
                    Hub Distribution
                  </h3>
                  <div className="mt-4 space-y-2.5 text-[12px]">
                    {branches.map((br) => {
                      const count = vehicles.filter(
                        (v) => v.city === br.city
                      ).length;
                      const hubRev = bookings
                        .filter(
                          (b) => b.city === br.city && b.status !== "Cancelled"
                        )
                        .reduce((s, b) => s + b.totalAmount, 0);
                      return (
                        <div
                          key={br.id}
                          className="flex items-center justify-between rounded-[8px] bg-[#f6f8f6] px-3.5 py-2.5"
                        >
                          <div>
                            <p className="font-semibold text-[#192e27]">
                              {br.city}
                            </p>
                            <p className="text-[11px] text-[#6b7871]">
                              {count} vehicles stationed
                            </p>
                          </div>
                          <span className="font-semibold text-[#194c3b]">
                            {formatINR(hubRev)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* SETTINGS SECTION */}
          {section === "settings" && (
            <div className="space-y-6">
              <div>
                <h1 className="text-[24px] font-semibold text-[#192e27]">
                  Workspace Settings
                </h1>
                <p className="mt-1 text-[13px] text-[#6b7871]">
                  Manage Indian GST rates, doorstep hub delivery fees, and fleet
                  defaults.
                </p>
              </div>

              {settingsNotice && (
                <div className="rounded-[8px] border border-[#194c3b]/30 bg-[#e4eedc] px-3.5 py-2.5 text-[12px] text-[#194c3b]">
                  {settingsNotice}
                </div>
              )}

              <div className="rounded-[12px] border border-[#dfe5de] bg-white p-6">
                <h2 className="text-[16px] font-semibold text-[#192e27]">
                  Indian Tariff &amp; GST Settings
                </h2>
                <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-[#6b7871]">
                      GST Rate (%)
                    </label>
                    <input
                      type="number"
                      value={settings.gstPercent}
                      onChange={(e) =>
                        updateSettings({ gstPercent: Number(e.target.value) })
                      }
                      className="w-full rounded-[9px] border border-[#dfe5de] px-3 py-2 text-[13px]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-[#6b7871]">
                      Doorstep Delivery Fee (₹)
                    </label>
                    <input
                      type="number"
                      value={settings.doorstepFee}
                      onChange={(e) =>
                        updateSettings({ doorstepFee: Number(e.target.value) })
                      }
                      className="w-full rounded-[9px] border border-[#dfe5de] px-3 py-2 text-[13px]"
                    />
                  </div>
                  <div className="flex items-end">
                    <button
                      type="button"
                      disabled={!firebaseConnected}
                      onClick={async () => {
                        await seedFirestoreNow();
                        setSettingsNotice(
                          "Imported starter Indian fleet & bookings."
                        );
                      }}
                      className="h-[40px] w-full rounded-[9px] bg-[#f0f3ee] text-[13px] font-semibold text-[#194c3b] disabled:opacity-50"
                    >
                      Import Starter Indian Fleet
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* HELP CENTER */}
          {section === "help" && (
            <div className="rounded-[12px] border border-[#dfe5de] bg-white p-6">
              <h1 className="text-[22px] font-semibold text-[#192e27]">
                Roam India Operations Playbook
              </h1>
              <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
                {[
                  {
                    title: "DL & Aadhaar KYC Verification",
                    body: "Before marking any booking Active, verify the customer's original Indian Driving Licence matches the DL number logged in Bookings.",
                  },
                  {
                    title: "FASTag & Toll Settlement",
                    body: "All Cars, Vans, Trucks, and Buses carry active NETC FASTags. Toll deductions reflect in the Payments ledger upon trip completion.",
                  },
                  {
                    title: "GST Invoicing (SAC 996601)",
                    body: "Corporate GST bookings generate compliant tax invoices. Adjust the default GST % anytime inside Settings.",
                  },
                  {
                    title: "24/7 Pan-India RSA Dispatch",
                    body: "For highway breakdowns, call 1800-209-7626 and mark the vehicle status as Maintenance so it cannot be double-booked.",
                  },
                ].map((card) => (
                  <div
                    key={card.title}
                    className="rounded-[10px] border border-[#dfe5de] bg-[#f6f8f6] p-4"
                  >
                    <h3 className="flex items-center gap-1.5 text-[14px] font-semibold text-[#192e27]">
                      <ArrowUpRight className="h-4 w-4 text-[#194c3b]" />
                      {card.title}
                    </h3>
                    <p className="mt-1.5 text-[12px] leading-relaxed text-[#6b7871]">
                      {card.body}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </main>
      </div>

      {/* MOBILE ADMIN BOTTOM NAVIGATION (matching Figma 2:21) */}
      <nav className="fixed inset-x-0 bottom-0 z-30 flex h-[76px] items-center justify-around border-t border-[#dfe5de] bg-white px-2 lg:hidden">
        {(
          [
            { id: "overview", label: "Overview", icon: LayoutGrid },
            { id: "bookings", label: "Bookings", icon: Calendar },
            { id: "vehicles", label: "Vehicles", icon: Car },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const active = section === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setSection(item.id)}
              className="flex flex-col items-center gap-1 px-3 py-1"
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
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => setMobileMenuOpen((v) => !v)}
          className="flex flex-col items-center gap-1 px-3 py-1"
        >
          <Menu
            className={`h-5 w-5 ${
              mobileMenuOpen ? "text-[#194c3b]" : "text-[#6b7871]"
            }`}
          />
          <span className="text-[10px] text-[#6b7871]">More</span>
        </button>
      </nav>

      <AdminNewBookingModal
        open={newBookingOpen}
        onClose={() => setNewBookingOpen(false)}
      />
      <AdminVehicleModal
        key={editingVehicle?.id || (vehicleModalOpen ? "new" : "closed")}
        open={vehicleModalOpen}
        editingVehicle={editingVehicle}
        onClose={() => setVehicleModalOpen(false)}
      />
    </div>
  );
}
