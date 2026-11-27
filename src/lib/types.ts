export type VehicleCategory = "Cars" | "Motorcycles" | "Vans" | "Trucks" | "Buses";
export type TransmissionType = "Automatic" | "Manual";
export type FuelType = "Petrol" | "Diesel" | "Electric" | "Hybrid" | "CNG";
export type VehicleStatus = "available" | "on_rent" | "maintenance";

export type BookingStatus =
  | "Pending"
  | "Confirmed"
  | "Active"
  | "Completed"
  | "Cancelled";

export type PaymentMethod = "UPI" | "Card" | "NetBanking" | "Corporate GST";
export type PaymentStatus = "Paid" | "Pending" | "Refunded";

export interface Branch {
  id: string;
  city: string;
  hubName: string;
  address: string;
  phone: string;
  isMain?: boolean;
}

export interface Vehicle {
  id: string;
  name: string;
  brand: string;
  category: VehicleCategory;
  subType: string;
  fuel: FuelType;
  transmission: TransmissionType;
  seats: number;
  pricePerDay: number; // INR
  rating: number;
  tripsCount: number;
  badge: string;
  image: string;
  city: string;
  registrationNumber: string;
  status: VehicleStatus;
  freeCancellation: boolean;
  instantBooking: boolean;
  fastagIncluded: boolean;
  kmLimitPerDay: number;
  odometerKm: number;
  nextServiceNote?: string;
  description: string;
}

export interface Customer {
  id: string;
  name: string;
  email: string;
  phone: string;
  city: string;
  dlNumber: string;
  kycVerified: boolean;
  totalBookings: number;
  totalSpent: number;
  joinedAt: string;
}

export interface Booking {
  id: string;
  code: string; // e.g. #RM-2048
  customerId: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  dlNumber: string;
  vehicleId: string;
  vehicleName: string;
  vehicleCategory: VehicleCategory;
  city: string;
  pickupDate: string; // YYYY-MM-DD
  pickupTime: string; // HH:mm
  returnDate: string; // YYYY-MM-DD
  returnTime: string; // HH:mm
  days: number;
  baseAmount: number;
  gstAmount: number;
  addonsAmount: number;
  totalAmount: number;
  status: BookingStatus;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  doorstepDelivery: boolean;
  createdAt: string;
  notes?: string;
}

export interface PaymentRecord {
  id: string;
  bookingId: string;
  bookingCode: string;
  customerName: string;
  amount: number;
  gstAmount: number;
  method: PaymentMethod;
  upiOrRef: string;
  status: PaymentStatus;
  paidAt: string;
  city: string;
}

export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  phone: string;
  city: string;
  dlNumber: string;
  role: "client" | "admin";
  kycVerified: boolean;
}

export interface FirebaseRuntimeConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
}
