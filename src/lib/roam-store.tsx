"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  setDoc,
  updateDoc,
  writeBatch,
} from "firebase/firestore";
import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from "firebase/auth";
import {
  Booking,
  BookingStatus,
  Branch,
  Customer,
  FirebaseRuntimeConfig,
  PaymentMethod,
  PaymentRecord,
  UserProfile,
  Vehicle,
  VehicleStatus,
} from "./types";
import {
  buildInitialBookings,
  buildInitialCustomers,
  buildInitialPayments,
  INDIAN_BRANCHES,
  INITIAL_VEHICLES,
} from "./indian-seed";
import {
  DEFAULT_FIREBASE_PROJECT_ID,
  getFirebaseServices,
  resetFirebaseCache,
  saveStoredRuntimeConfig,
} from "./firebase";
import { diffDays, todayISO } from "./format";

const STORAGE_KEY = "roam_india_store_v2";
const LEGACY_STORAGE_KEY = "roam_india_store_v1";
const USER_KEY = "roam_india_user_v1";
const SAVED_KEY = "roam_india_saved_v1";
const SETTINGS_KEY = "roam_india_settings_v1";
const SYNC_CHANNEL = "roam_india_live_sync";

interface PersistedData {
  vehicles: Vehicle[];
  bookings: Booking[];
  customers: Customer[];
  payments: PaymentRecord[];
  branches: Branch[];
}

export interface CreateBookingInput {
  vehicleId: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  dlNumber: string;
  pickupDate: string;
  pickupTime: string;
  returnDate: string;
  returnTime: string;
  paymentMethod: PaymentMethod;
  doorstepDelivery: boolean;
  notes?: string;
  initialStatus?: BookingStatus;
}

interface RoamSettings {
  gstPercent: number;
  doorstepFee: number;
  selectedBranchCity: string;
}

interface RoamContextValue {
  ready: boolean;
  dataSource: "loading" | "firebase" | "local";
  lastSyncedAt: string | null;
  vehicles: Vehicle[];
  bookings: Booking[];
  customers: Customer[];
  payments: PaymentRecord[];
  branches: Branch[];
  savedVehicleIds: string[];
  user: UserProfile | null;
  settings: RoamSettings;
  firebaseConnected: boolean;
  firebaseProjectId: string;
  firebaseError: string | null;
  toggleSavedVehicle: (vehicleId: string) => void;
  createBooking: (input: CreateBookingInput) => Promise<Booking>;
  updateBookingStatus: (bookingId: string, status: BookingStatus) => Promise<void>;
  addVehicle: (vehicle: Omit<Vehicle, "id" | "rating" | "tripsCount">) => Promise<Vehicle>;
  updateVehicle: (vehicleId: string, patch: Partial<Vehicle>) => Promise<void>;
  deleteVehicle: (vehicleId: string) => Promise<void>;
  setVehicleStatus: (vehicleId: string, status: VehicleStatus, note?: string) => Promise<void>;
  addCustomer: (customer: Omit<Customer, "id" | "totalBookings" | "totalSpent" | "joinedAt">) => Promise<Customer>;
  toggleCustomerKyc: (customerId: string) => Promise<void>;
  updateSettings: (patch: Partial<RoamSettings>) => Promise<void>;
  dropAllBookings: () => Promise<void>;
  signInDemo: (role: "client", custom?: Partial<UserProfile>) => void;
  signInAdminServer: (username: string, password: string) => Promise<void>;
  signInAdminWithEmail: (email: string, password: string) => Promise<void>;
  signInAdminWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (name: string, email: string, password: string, phone: string, dlNumber: string) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  saveFirebaseConfig: (cfg: FirebaseRuntimeConfig | null) => Promise<void>;
  seedFirestoreNow: () => Promise<void>;
  resetLocalDemoData: () => void;
}

const RoamContext = createContext<RoamContextValue | null>(null);

const EMPTY_DATA: PersistedData = {
  vehicles: [],
  bookings: [],
  customers: [],
  payments: [],
  branches: [],
};

async function restSyncDoc(
  projectId: string,
  collectionName: string,
  docId: string,
  payload?: Record<string, unknown>,
  method: "SET" | "DELETE" = "SET"
) {
  await fetch("/api/roam", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      projectId,
      collection: collectionName,
      docId,
      method,
      payload,
    }),
  });
}

function createInitialPersisted(anchorDate?: string): PersistedData {
  return {
    vehicles: INITIAL_VEHICLES,
    bookings: buildInitialBookings(),
    customers: buildInitialCustomers(anchorDate),
    payments: buildInitialPayments(),
    branches: INDIAN_BRANCHES,
  };
}

function readLocalPersisted(): PersistedData {
  if (typeof window === "undefined") return EMPTY_DATA;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY_DATA;
    const parsed = JSON.parse(raw) as Partial<PersistedData>;
    return {
      vehicles: Array.isArray(parsed.vehicles) ? parsed.vehicles : [],
      bookings: Array.isArray(parsed.bookings) ? parsed.bookings : [],
      customers: Array.isArray(parsed.customers) ? parsed.customers : [],
      payments: Array.isArray(parsed.payments) ? parsed.payments : [],
      branches: Array.isArray(parsed.branches) ? parsed.branches : [],
    };
  } catch {
    return EMPTY_DATA;
  }
}

export function RoamStoreProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [dataSource, setDataSource] = useState<"loading" | "firebase" | "local">("loading");
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [data, setData] = useState<PersistedData>(EMPTY_DATA);
  const [savedVehicleIds, setSavedVehicleIds] = useState<string[]>([]);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [settings, setSettings] = useState<RoamSettings>({
    gstPercent: 18,
    doorstepFee: 299,
    selectedBranchCity: "Bengaluru, KA",
  });
  const [firebaseConnected, setFirebaseConnected] = useState(false);
  const [firebaseProjectId, setFirebaseProjectId] = useState(DEFAULT_FIREBASE_PROJECT_ID);
  const [firebaseError, setFirebaseError] = useState<string | null>(null);
  const [configVersion, setConfigVersion] = useState(0);

  const broadcastLocalUpdate = useCallback((next: PersistedData) => {
    if (typeof window === "undefined") return;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    try {
      const ch = new BroadcastChannel(SYNC_CHANNEL);
      ch.postMessage({ type: "store_update", ts: Date.now() });
      ch.close();
    } catch {
      // BroadcastChannel may not be available in all contexts
    }
  }, []);

  // Load saved ids, client profile, settings, and verify server-side admin cookie
  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      try {
        window.localStorage.removeItem(LEGACY_STORAGE_KEY);
        const savedRaw = window.localStorage.getItem(SAVED_KEY);
        if (savedRaw) setSavedVehicleIds(JSON.parse(savedRaw));

        // Never trust role:"admin" from localStorage — only restore client profiles here
        const userRaw = window.localStorage.getItem(USER_KEY);
        if (userRaw) {
          const parsed = JSON.parse(userRaw) as UserProfile;
          if (parsed.role === "client") {
            setUser(parsed);
          } else {
            window.localStorage.removeItem(USER_KEY);
          }
        }

        const settingsRaw = window.localStorage.getItem(SETTINGS_KEY);
        if (settingsRaw)
          setSettings((prev) => ({ ...prev, ...JSON.parse(settingsRaw) }));
      } catch {
        // ignore storage parse error
      }
    });

    fetch("/api/admin-auth", { cache: "no-store" })
      .then((r) => r.json())
      .then((res: { authenticated?: boolean; user?: UserProfile }) => {
        if (!active) return;
        if (res.authenticated && res.user) {
          setUser(res.user);
        }
      })
      .catch(() => {
        // ignore
      });

    return () => {
      active = false;
    };
  }, []);

  // Initialize Firebase listeners OR localStorage sync
  useEffect(() => {
    const services = getFirebaseServices();

    if (!services.configured || !services.db) {
      let cancelled = false;
      const controller = new AbortController();
      const timeoutId = setTimeout(() => {
        controller.abort();
        if (!cancelled) {
          setFirebaseConnected(false);
          setDataSource("local");
          setData(readLocalPersisted());
          setReady(true);
        }
      }, 4000);

      queueMicrotask(() => {
        setFirebaseProjectId(services.projectId);
        setDataSource("loading");
      });

      fetch(`/api/roam?projectId=${encodeURIComponent(services.projectId)}`, {
        cache: "no-store",
        signal: controller.signal,
      })
        .then((r) => r.json())
        .then(
          (res: {
            connected: boolean;
            projectId: string;
            error?: string | null;
            data?: PersistedData & { settings?: Partial<RoamSettings> | null };
          }) => {
            clearTimeout(timeoutId);
            if (cancelled) return;
            if (res.connected && res.data) {
              setFirebaseConnected(true);
              setFirebaseError(res.error || null);
              setDataSource("firebase");
              setData({
                vehicles: res.data.vehicles || [],
                bookings: (res.data.bookings || []).sort((a, b) =>
                  b.code.localeCompare(a.code)
                ),
                customers: res.data.customers || [],
                payments: res.data.payments || [],
                branches: res.data.branches || [],
              });
              if (res.data.settings) {
                setSettings((prev) => ({ ...prev, ...res.data!.settings }));
              }
            } else {
              setFirebaseConnected(false);
              setFirebaseError(
                res.error ||
                  "Firebase Web Config (apiKey / appId) is not configured yet."
              );
              setDataSource("local");
              setData(readLocalPersisted());
            }
            setLastSyncedAt(new Date().toLocaleTimeString("en-IN"));
            setReady(true);
          }
        )
        .catch((err) => {
          clearTimeout(timeoutId);
          if (cancelled) return;
          setFirebaseConnected(false);
          setFirebaseError(
            err instanceof Error ? err.message : "Failed to reach /api/roam"
          );
          setDataSource("local");
          setData(readLocalPersisted());
          setReady(true);
        });

      const onStorage = (e: StorageEvent) => {
        if (e.key === STORAGE_KEY) {
          setData(readLocalPersisted());
        }
      };
      window.addEventListener("storage", onStorage);

      let ch: BroadcastChannel | null = null;
      try {
        ch = new BroadcastChannel(SYNC_CHANNEL);
        ch.onmessage = () => {
          setData(readLocalPersisted());
        };
      } catch {
        // ignore
      }

      return () => {
        cancelled = true;
        clearTimeout(timeoutId);
        controller.abort();
        window.removeEventListener("storage", onStorage);
        ch?.close();
      };
    }

    // Real Firebase Firestore listeners — strictly live DB with fast failure guard
    const db = services.db;
    const unsubs: Array<() => void> = [];
    let settled = false;

    queueMicrotask(() => {
      setFirebaseProjectId(services.projectId);
      setDataSource("loading");
      setData(EMPTY_DATA);
      setFirebaseConnected(true);
      setFirebaseError(null);
    });

    const fallbackToLocal = (errMsg?: string) => {
      if (settled) return;
      settled = true;
      if (errMsg) setFirebaseError(errMsg);
      setFirebaseConnected(false);
      setDataSource("local");
      setData(readLocalPersisted());
      setReady(true);
    };

    const connectTimer = setTimeout(() => {
      fallbackToLocal("Firestore connection timed out.");
    }, 3500);

    const markSynced = () => {
      settled = true;
      clearTimeout(connectTimer);
      setFirebaseConnected(true);
      setDataSource("firebase");
      setLastSyncedAt(new Date().toLocaleTimeString("en-IN"));
      setReady(true);
    };

    unsubs.push(
      onSnapshot(
        collection(db, "vehicles"),
        (snap) => {
          const items = snap.docs.map((d) => d.data() as Vehicle);
          setData((prev) => ({ ...prev, vehicles: items }));
          markSynced();
        },
        (err) => {
          clearTimeout(connectTimer);
          fallbackToLocal(err.message);
        }
      )
    );
    unsubs.push(
      onSnapshot(
        collection(db, "bookings"),
        (snap) => {
          const items = snap.docs
            .map((d) => d.data() as Booking)
            .sort((a, b) => b.code.localeCompare(a.code));
          setData((prev) => ({ ...prev, bookings: items }));
          markSynced();
        },
        (err) => {
          setFirebaseError(err.message);
        }
      )
    );
    unsubs.push(
      onSnapshot(
        collection(db, "customers"),
        (snap) => {
          const items = snap.docs.map((d) => d.data() as Customer);
          setData((prev) => ({ ...prev, customers: items }));
        },
        (err) => setFirebaseError(err.message)
      )
    );
    unsubs.push(
      onSnapshot(
        collection(db, "payments"),
        (snap) => {
          const items = snap.docs.map((d) => d.data() as PaymentRecord);
          setData((prev) => ({ ...prev, payments: items }));
        },
        (err) => setFirebaseError(err.message)
      )
    );
    unsubs.push(
      onSnapshot(
        collection(db, "branches"),
        (snap) => {
          const items = snap.docs.map((d) => d.data() as Branch);
          setData((prev) => ({ ...prev, branches: items }));
        },
        (err) => setFirebaseError(err.message)
      )
    );
    unsubs.push(
      onSnapshot(doc(db, "settings", "global"), (snap) => {
        if (snap.exists()) {
          const remote = snap.data() as Partial<RoamSettings>;
          setSettings((prev) => ({ ...prev, ...remote }));
        }
      })
    );

    let authUnsub = () => {};
    if (services.auth) {
      authUnsub = onAuthStateChanged(services.auth, (fbUser) => {
        if (fbUser) {
          setUser((prev) => {
            const next: UserProfile = {
              uid: fbUser.uid,
              name:
                fbUser.displayName ||
                prev?.name ||
                fbUser.email?.split("@")[0] ||
                "Roam User",
              email: fbUser.email || prev?.email || "",
              phone: prev?.phone || "+91 98450 22194",
              city: prev?.city || "Bengaluru, KA",
              dlNumber: prev?.dlNumber || "KA03 20210048291",
              role:
                prev?.role === "admin" || fbUser.email?.includes("admin")
                  ? "admin"
                  : "client",
              kycVerified: true,
            };
            if (typeof window !== "undefined") {
              window.localStorage.setItem(USER_KEY, JSON.stringify(next));
            }
            return next;
          });
        }
      });
    }

    return () => {
      clearTimeout(connectTimer);
      unsubs.forEach((u) => u());
      authUnsub();
    };
  }, [configVersion]);

  const toggleSavedVehicle = useCallback((vehicleId: string) => {
    setSavedVehicleIds((prev) => {
      const next = prev.includes(vehicleId)
        ? prev.filter((id) => id !== vehicleId)
        : [...prev, vehicleId];
      if (typeof window !== "undefined") {
        window.localStorage.setItem(SAVED_KEY, JSON.stringify(next));
      }
      return next;
    });
  }, []);

  const createBooking = useCallback(
    async (input: CreateBookingInput): Promise<Booking> => {
      const vehicle = data.vehicles.find((v) => v.id === input.vehicleId);
      if (!vehicle) throw new Error("Selected vehicle not found.");

      const days = diffDays(input.pickupDate, input.returnDate);
      const baseAmount = vehicle.pricePerDay * days;
      const addonsAmount = input.doorstepDelivery ? settings.doorstepFee : 0;
      const gstAmount = Math.round(((baseAmount + addonsAmount) * settings.gstPercent) / 100);
      const totalAmount = baseAmount + addonsAmount + gstAmount;

      const numericSuffix =
        Math.max(
          2048,
          ...data.bookings.map((b) => {
            const m = b.code.match(/\d+/);
            return m ? parseInt(m[0], 10) : 2048;
          })
        ) + 1;

      const bookingId = `bk-${numericSuffix}`;
      const code = `#RM-${numericSuffix}`;
      const status: BookingStatus =
        input.initialStatus || (vehicle.instantBooking ? "Confirmed" : "Pending");
      const paymentStatus = input.paymentMethod === "Corporate GST" ? "Pending" : "Paid";

      // Find or create customer
      let customer = data.customers.find(
        (c) =>
          c.email.toLowerCase() === input.customerEmail.toLowerCase() ||
          c.phone === input.customerPhone
      );

      if (!customer) {
        customer = {
          id: `cust-${Date.now()}`,
          name: input.customerName,
          email: input.customerEmail,
          phone: input.customerPhone,
          city: vehicle.city,
          dlNumber: input.dlNumber || "Pending DL",
          kycVerified: Boolean(input.dlNumber && input.dlNumber.length >= 8),
          totalBookings: 1,
          totalSpent: totalAmount,
          joinedAt: todayISO(),
        };
      } else {
        customer = {
          ...customer,
          dlNumber: input.dlNumber || customer.dlNumber,
          totalBookings: customer.totalBookings + 1,
          totalSpent: customer.totalSpent + totalAmount,
        };
      }

      const booking: Booking = {
        id: bookingId,
        code,
        customerId: customer.id,
        customerName: input.customerName,
        customerPhone: input.customerPhone,
        customerEmail: input.customerEmail,
        dlNumber: input.dlNumber,
        vehicleId: vehicle.id,
        vehicleName: vehicle.name,
        vehicleCategory: vehicle.category,
        city: vehicle.city,
        pickupDate: input.pickupDate,
        pickupTime: input.pickupTime,
        returnDate: input.returnDate,
        returnTime: input.returnTime,
        days,
        baseAmount,
        gstAmount,
        addonsAmount,
        totalAmount,
        status,
        paymentMethod: input.paymentMethod,
        paymentStatus,
        doorstepDelivery: input.doorstepDelivery,
        createdAt: todayISO(),
        notes: input.notes,
      };

      const payment: PaymentRecord = {
        id: `pay-${bookingId}`,
        bookingId,
        bookingCode: code,
        customerName: input.customerName,
        amount: totalAmount,
        gstAmount,
        method: input.paymentMethod,
        upiOrRef:
          input.paymentMethod === "UPI"
            ? `UPI/${Date.now().toString().slice(-8)}@okhdfcbank`
            : input.paymentMethod === "Corporate GST"
            ? `GSTINV-26-${numericSuffix}`
            : `RZP_IN_${Date.now().toString().slice(-6)}`,
        status: paymentStatus,
        paidAt: todayISO(),
        city: vehicle.city,
      };

      const nextVehicleStatus: VehicleStatus =
        status === "Active" ? "on_rent" : vehicle.status;

      const services = getFirebaseServices();
      if (firebaseConnected && services.db) {
        const batch = writeBatch(services.db);
        batch.set(doc(services.db, "bookings", booking.id), booking);
        batch.set(doc(services.db, "payments", payment.id), payment);
        batch.set(doc(services.db, "customers", customer.id), customer);
        if (nextVehicleStatus !== vehicle.status) {
          batch.update(doc(services.db, "vehicles", vehicle.id), {
            status: nextVehicleStatus,
            tripsCount: vehicle.tripsCount + 1,
          });
        }
        await batch.commit();
      } else {
        if (firebaseConnected) {
          await Promise.all([
            restSyncDoc(firebaseProjectId, "bookings", booking.id, booking as unknown as Record<string, unknown>),
            restSyncDoc(firebaseProjectId, "payments", payment.id, payment as unknown as Record<string, unknown>),
            restSyncDoc(firebaseProjectId, "customers", customer.id, customer as unknown as Record<string, unknown>),
          ]);
        }
        setData((prev) => {
          const hasCust = prev.customers.some((c) => c.id === customer!.id);
          const next: PersistedData = {
            ...prev,
            bookings: [booking, ...prev.bookings],
            payments: [payment, ...prev.payments],
            customers: hasCust
              ? prev.customers.map((c) => (c.id === customer!.id ? customer! : c))
              : [customer!, ...prev.customers],
            vehicles: prev.vehicles.map((v) =>
              v.id === vehicle.id
                ? {
                    ...v,
                    status: nextVehicleStatus,
                    tripsCount: v.tripsCount + 1,
                  }
                : v
            ),
          };
          broadcastLocalUpdate(next);
          return next;
        });
      }

      return booking;
    },
    [
      broadcastLocalUpdate,
      data.bookings,
      data.customers,
      data.vehicles,
      firebaseConnected,
      settings.doorstepFee,
      settings.gstPercent,
    ]
  );

  const updateBookingStatus = useCallback(
    async (bookingId: string, status: BookingStatus) => {
      const target = data.bookings.find((b) => b.id === bookingId);
      if (!target) return;

      const nextVehicleStatus: VehicleStatus | null =
        status === "Active"
          ? "on_rent"
          : status === "Completed" || status === "Cancelled"
          ? "available"
          : null;

      const nextPayStatus =
        status === "Cancelled" && target.paymentStatus === "Paid"
          ? "Refunded"
          : status === "Confirmed" || status === "Active"
          ? "Paid"
          : target.paymentStatus;

      const services = getFirebaseServices();
      if (firebaseConnected && services.db) {
        const batch = writeBatch(services.db);
        batch.update(doc(services.db, "bookings", bookingId), {
          status,
          paymentStatus: nextPayStatus,
        });
        batch.update(doc(services.db, "payments", `pay-${bookingId}`), {
          status: nextPayStatus,
        });
        if (nextVehicleStatus) {
          batch.update(doc(services.db, "vehicles", target.vehicleId), {
            status: nextVehicleStatus,
          });
        }
        await batch.commit();
      } else {
        setData((prev) => {
          const next: PersistedData = {
            ...prev,
            bookings: prev.bookings.map((b) =>
              b.id === bookingId
                ? { ...b, status, paymentStatus: nextPayStatus }
                : b
            ),
            payments: prev.payments.map((p) =>
              p.bookingId === bookingId ? { ...p, status: nextPayStatus } : p
            ),
            vehicles: nextVehicleStatus
              ? prev.vehicles.map((v) =>
                  v.id === target.vehicleId
                    ? { ...v, status: nextVehicleStatus }
                    : v
                )
              : prev.vehicles,
          };
          broadcastLocalUpdate(next);
          return next;
        });
      }
    },
    [broadcastLocalUpdate, data.bookings, firebaseConnected]
  );

  const addVehicle = useCallback(
    async (
      vehicleInput: Omit<Vehicle, "id" | "rating" | "tripsCount">
    ): Promise<Vehicle> => {
      const vehicle: Vehicle = {
        ...vehicleInput,
        id: `veh-${Date.now()}`,
        rating: 4.9,
        tripsCount: 0,
      };
      const services = getFirebaseServices();
      if (firebaseConnected && services.db) {
        await setDoc(doc(services.db, "vehicles", vehicle.id), vehicle);
      } else {
        if (firebaseConnected) {
          await restSyncDoc(firebaseProjectId, "vehicles", vehicle.id, vehicle as unknown as Record<string, unknown>);
        }
        setData((prev) => {
          const next = { ...prev, vehicles: [vehicle, ...prev.vehicles] };
          broadcastLocalUpdate(next);
          return next;
        });
      }
      return vehicle;
    },
    [broadcastLocalUpdate, firebaseConnected, firebaseProjectId]
  );

  const updateVehicle = useCallback(
    async (vehicleId: string, patch: Partial<Vehicle>) => {
      const services = getFirebaseServices();
      if (firebaseConnected && services.db) {
        await updateDoc(doc(services.db, "vehicles", vehicleId), patch);
      } else {
        if (firebaseConnected) {
          const existing = data.vehicles.find((v) => v.id === vehicleId);
          if (existing) {
            await restSyncDoc(firebaseProjectId, "vehicles", vehicleId, { ...existing, ...patch } as unknown as Record<string, unknown>);
          }
        }
        setData((prev) => {
          const next = {
            ...prev,
            vehicles: prev.vehicles.map((v) =>
              v.id === vehicleId ? { ...v, ...patch } : v
            ),
          };
          broadcastLocalUpdate(next);
          return next;
        });
      }
    },
    [broadcastLocalUpdate, data.vehicles, firebaseConnected, firebaseProjectId]
  );

  const deleteVehicle = useCallback(
    async (vehicleId: string) => {
      const services = getFirebaseServices();
      if (firebaseConnected && services.db) {
        await deleteDoc(doc(services.db, "vehicles", vehicleId));
      } else {
        if (firebaseConnected) {
          await restSyncDoc(firebaseProjectId, "vehicles", vehicleId, undefined, "DELETE");
        }
        setData((prev) => {
          const next = {
            ...prev,
            vehicles: prev.vehicles.filter((v) => v.id !== vehicleId),
          };
          broadcastLocalUpdate(next);
          return next;
        });
      }
    },
    [broadcastLocalUpdate, firebaseConnected, firebaseProjectId]
  );

  const setVehicleStatus = useCallback(
    async (vehicleId: string, status: VehicleStatus, note?: string) => {
      const patch: Partial<Vehicle> = {
        status,
        ...(note !== undefined ? { nextServiceNote: note } : {}),
      };
      await updateVehicle(vehicleId, patch);
    },
    [updateVehicle]
  );

  const addCustomer = useCallback(
    async (
      input: Omit<Customer, "id" | "totalBookings" | "totalSpent" | "joinedAt">
    ): Promise<Customer> => {
      const customer: Customer = {
        ...input,
        id: `cust-${Date.now()}`,
        totalBookings: 0,
        totalSpent: 0,
        joinedAt: todayISO(),
      };
      const services = getFirebaseServices();
      if (firebaseConnected && services.db) {
        await setDoc(doc(services.db, "customers", customer.id), customer);
      } else {
        setData((prev) => {
          const next = { ...prev, customers: [customer, ...prev.customers] };
          broadcastLocalUpdate(next);
          return next;
        });
      }
      return customer;
    },
    [broadcastLocalUpdate, firebaseConnected]
  );

  const toggleCustomerKyc = useCallback(
    async (customerId: string) => {
      const target = data.customers.find((c) => c.id === customerId);
      if (!target) return;
      const services = getFirebaseServices();
      if (firebaseConnected && services.db) {
        await updateDoc(doc(services.db, "customers", customerId), {
          kycVerified: !target.kycVerified,
        });
      } else {
        setData((prev) => {
          const next = {
            ...prev,
            customers: prev.customers.map((c) =>
              c.id === customerId ? { ...c, kycVerified: !c.kycVerified } : c
            ),
          };
          broadcastLocalUpdate(next);
          return next;
        });
      }
    },
    [broadcastLocalUpdate, data.customers, firebaseConnected]
  );

  const updateSettings = useCallback(
    async (patch: Partial<RoamSettings>) => {
      const next = { ...settings, ...patch };
      setSettings(next);
      if (typeof window !== "undefined") {
        window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
      }
      const services = getFirebaseServices();
      if (firebaseConnected && services.db) {
        await setDoc(doc(services.db, "settings", "global"), next, {
          merge: true,
        });
      }
    },
    [firebaseConnected, settings]
  );

  const signInDemo = useCallback(
    (_role: "client", custom?: Partial<UserProfile>) => {
      const profile: UserProfile = {
        uid: "cust-1",
        name: custom?.name || "Aarav Sharma",
        email: custom?.email || "aarav.sharma@roam.in",
        phone: custom?.phone || "+91 98450 22194",
        city: custom?.city || "Bengaluru, KA",
        dlNumber: custom?.dlNumber || "KA03 20210048291",
        role: "client",
        kycVerified: true,
      };
      setUser(profile);
      if (typeof window !== "undefined") {
        window.localStorage.setItem(USER_KEY, JSON.stringify(profile));
      }
    },
    []
  );

  const signInAdminServer = useCallback(
    async (username: string, password: string) => {
      const res = await fetch("/api/admin-auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        error?: string;
        user?: UserProfile;
      };
      if (!res.ok || !json.ok || !json.user) {
        throw new Error(json.error || "Invalid admin username or password.");
      }
      setUser(json.user);
    },
    []
  );

  const signInAdminWithEmail = useCallback(
    async (email: string, password: string) => {
      const services = getFirebaseServices();
      if (!services.configured || !services.auth) {
        throw new Error(
          "Firebase Auth is not configured yet. Connect roam-1b5ac or use Admin Demo Sign-in."
        );
      }
      const cred = await signInWithEmailAndPassword(
        services.auth,
        email,
        password
      );
      const profile: UserProfile = {
        uid: cred.user.uid,
        name:
          cred.user.displayName ||
          cred.user.email?.split("@")[0] ||
          "Fleet Admin",
        email: cred.user.email || email,
        phone: "+91 80 4123 8890",
        city: "Bengaluru, KA",
        dlNumber: "ADMIN-VERIFIED",
        role: "admin",
        kycVerified: true,
      };
      setUser(profile);
      if (typeof window !== "undefined") {
        window.localStorage.setItem(USER_KEY, JSON.stringify(profile));
      }
    },
    []
  );

  const signInAdminWithGoogle = useCallback(async () => {
    const services = getFirebaseServices();
    if (!services.configured || !services.auth) {
      throw new Error("Firebase Auth is not configured yet.");
    }
    const provider = new GoogleAuthProvider();
    const cred = await signInWithPopup(services.auth, provider);
    const profile: UserProfile = {
      uid: cred.user.uid,
      name: cred.user.displayName || "Fleet Admin",
      email: cred.user.email || "",
      phone: "+91 80 4123 8890",
      city: "Bengaluru, KA",
      dlNumber: "ADMIN-VERIFIED",
      role: "admin",
      kycVerified: true,
    };
    setUser(profile);
    if (typeof window !== "undefined") {
      window.localStorage.setItem(USER_KEY, JSON.stringify(profile));
    }
  }, []);

  const signInWithEmail = useCallback(async (email: string, password: string) => {
    const services = getFirebaseServices();
    if (!services.configured || !services.auth) {
      throw new Error("Firebase Auth is not configured yet. Use Demo Sign-in or configure Firebase in Admin Settings.");
    }
    await signInWithEmailAndPassword(services.auth, email, password);
  }, []);

  const signUpWithEmail = useCallback(
    async (
      name: string,
      email: string,
      password: string,
      phone: string,
      dlNumber: string
    ) => {
      const services = getFirebaseServices();
      if (!services.configured || !services.auth) {
        throw new Error("Firebase Auth is not configured yet.");
      }
      const cred = await createUserWithEmailAndPassword(services.auth, email, password);
      await updateProfile(cred.user, { displayName: name });
      const profile: UserProfile = {
        uid: cred.user.uid,
        name,
        email,
        phone,
        city: "Bengaluru, KA",
        dlNumber,
        role: "client",
        kycVerified: Boolean(dlNumber),
      };
      setUser(profile);
      if (typeof window !== "undefined") {
        window.localStorage.setItem(USER_KEY, JSON.stringify(profile));
      }
    },
    []
  );

  const signInWithGoogle = useCallback(async () => {
    const services = getFirebaseServices();
    if (!services.configured || !services.auth) {
      throw new Error("Firebase Auth is not configured yet.");
    }
    const provider = new GoogleAuthProvider();
    await signInWithPopup(services.auth, provider);
  }, []);

  const logout = useCallback(async () => {
    const services = getFirebaseServices();
    if (services.configured && services.auth) {
      try {
        await signOut(services.auth);
      } catch {
        // ignore
      }
    }
    try {
      await fetch("/api/admin-auth", { method: "DELETE" });
    } catch {
      // ignore
    }
    setUser(null);
    if (typeof window !== "undefined") {
      window.localStorage.removeItem(USER_KEY);
    }
  }, []);

  const dropAllBookings = useCallback(async () => {
    const services = getFirebaseServices();
    if (firebaseConnected && services.db) {
      const batch = writeBatch(services.db);
      data.bookings.forEach((b) =>
        batch.delete(doc(services.db!, "bookings", b.id))
      );
      data.payments.forEach((p) =>
        batch.delete(doc(services.db!, "payments", p.id))
      );
      data.vehicles
        .filter((v) => v.status === "on_rent")
        .forEach((v) =>
          batch.update(doc(services.db!, "vehicles", v.id), {
            status: "available",
          })
        );
      await batch.commit();
    } else {
      if (firebaseConnected) {
        await Promise.all([
          ...data.bookings.map((b) =>
            restSyncDoc(firebaseProjectId, "bookings", b.id, undefined, "DELETE")
          ),
          ...data.payments.map((p) =>
            restSyncDoc(firebaseProjectId, "payments", p.id, undefined, "DELETE")
          ),
        ]);
      }
      setData((prev) => {
        const next: PersistedData = {
          ...prev,
          bookings: [],
          payments: [],
          vehicles: prev.vehicles.map((v) =>
            v.status === "on_rent" ? { ...v, status: "available" } : v
          ),
        };
        broadcastLocalUpdate(next);
        return next;
      });
    }
  }, [
    broadcastLocalUpdate,
    data.bookings,
    data.payments,
    data.vehicles,
    firebaseConnected,
    firebaseProjectId,
  ]);

  const saveFirebaseConfig = useCallback(
    async (cfg: FirebaseRuntimeConfig | null) => {
      saveStoredRuntimeConfig(cfg);
      resetFirebaseCache();
      setConfigVersion((v) => v + 1);
    },
    []
  );

  const seedFirestoreNow = useCallback(async () => {
    const services = getFirebaseServices();
    if (!services.configured || !services.db) {
      throw new Error("Connect Firebase config first before seeding Firestore.");
    }
    const seed = createInitialPersisted(todayISO());
    const batch = writeBatch(services.db);
    seed.vehicles.forEach((v) => batch.set(doc(services.db!, "vehicles", v.id), v));
    seed.bookings.forEach((b) => batch.set(doc(services.db!, "bookings", b.id), b));
    seed.customers.forEach((c) => batch.set(doc(services.db!, "customers", c.id), c));
    seed.payments.forEach((p) => batch.set(doc(services.db!, "payments", p.id), p));
    seed.branches.forEach((br) => batch.set(doc(services.db!, "branches", br.id), br));
    batch.set(doc(services.db!, "settings", "global"), settings);
    await batch.commit();
    setLastSyncedAt(new Date().toLocaleTimeString("en-IN"));
  }, [settings]);

  const resetLocalDemoData = useCallback(() => {
    const seed = createInitialPersisted(todayISO());
    setData(seed);
    broadcastLocalUpdate(seed);
  }, [broadcastLocalUpdate]);

  const value = useMemo<RoamContextValue>(
    () => ({
      ready,
      dataSource,
      lastSyncedAt,
      vehicles: data.vehicles,
      bookings: data.bookings,
      customers: data.customers,
      payments: data.payments,
      branches: data.branches,
      savedVehicleIds,
      user,
      settings,
      firebaseConnected,
      firebaseProjectId,
      firebaseError,
      toggleSavedVehicle,
      createBooking,
      updateBookingStatus,
      addVehicle,
      updateVehicle,
      deleteVehicle,
      setVehicleStatus,
      addCustomer,
      toggleCustomerKyc,
      updateSettings,
      dropAllBookings,
      signInDemo,
      signInAdminServer,
      signInAdminWithEmail,
      signInAdminWithGoogle,
      signInWithEmail,
      signUpWithEmail,
      signInWithGoogle,
      logout,
      saveFirebaseConfig,
      seedFirestoreNow,
      resetLocalDemoData,
    }),
    [
      ready,
      dataSource,
      lastSyncedAt,
      data,
      savedVehicleIds,
      user,
      settings,
      firebaseConnected,
      firebaseProjectId,
      firebaseError,
      toggleSavedVehicle,
      createBooking,
      updateBookingStatus,
      addVehicle,
      updateVehicle,
      deleteVehicle,
      setVehicleStatus,
      addCustomer,
      toggleCustomerKyc,
      updateSettings,
      dropAllBookings,
      signInDemo,
      signInAdminServer,
      signInAdminWithEmail,
      signInAdminWithGoogle,
      signInWithEmail,
      signUpWithEmail,
      signInWithGoogle,
      logout,
      saveFirebaseConfig,
      seedFirestoreNow,
      resetLocalDemoData,
    ]
  );

  return <RoamContext.Provider value={value}>{children}</RoamContext.Provider>;
}

export function useRoamStore(): RoamContextValue {
  const ctx = useContext(RoamContext);
  if (!ctx) {
    throw new Error("useRoamStore must be used inside RoamStoreProvider");
  }
  return ctx;
}
