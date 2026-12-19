export type FuelType = 'PETROL' | 'DIESEL' | 'CNG' | 'ELECTRIC' | 'HYBRID';
export type BookingStatus = 'SCHEDULED' | 'CHECKED_IN' | 'CONVERTED' | 'CANCELLED';
export type JobStatus = 'OPEN' | 'IN_PROGRESS' | 'ON_HOLD' | 'COMPLETED' | 'DELIVERED';
export type AvailabilityStatus = 'AVAILABLE' | 'BUSY' | 'ON_LEAVE';

export interface Customer { customerId: number; customerCode: string; fullName: string; phone: string; email: string; address: string | null; }
export interface CustomerRequest { customerCode: string; fullName: string; phone: string; email: string; address: string; }

export interface Vehicle { vehicleId: number; registrationNumber: string; make: string; model: string; year: number; fuelType: FuelType; customerId: number; customerName: string; odometerReading: number; }
export interface VehicleRequest { registrationNumber: string; make: string; model: string; year: number; fuelType: FuelType; customerId: number; odometerReading: number; }

export interface ServiceBooking { bookingId: number; bookingNumber: string; vehicleId: number; vehicleRegistrationNumber: string; customerName: string; bookingDate: string; preferredDate: string; complaint: string; bookingStatus: BookingStatus; }
export interface BookingRequest { bookingNumber: string; vehicleId: number; bookingDate: string; preferredDate: string; complaint: string; bookingStatus: BookingStatus; }

export interface Technician { technicianId: number; technicianCode: string; fullName: string; skillArea: string; phone: string; availabilityStatus: AvailabilityStatus; }
export interface TechnicianRequest { technicianCode: string; fullName: string; skillArea: string; phone: string; availabilityStatus: AvailabilityStatus; }

export interface JobCard { jobCardId: number; jobCardNumber: string; bookingId: number; bookingNumber: string; technicianId: number | null; technicianName: string | null; vehicleRegistrationNumber: string; openedDate: string; promisedDate: string; labourEstimate: number; jobStatus: JobStatus; completionNotes: string | null; }
export interface JobCardRequest { jobCardNumber: string; bookingId: number; technicianId: number | null; openedDate: string; promisedDate: string; labourEstimate: number; jobStatus: JobStatus; completionNotes: string; }

export interface DashboardSummary {
  totalCustomers: number; totalVehicles: number; totalBookings: number; totalTechnicians: number;
  totalJobCards: number; availableTechnicians: number;
  jobsByStatus: Record<string, number>; bookingsByStatus: Record<string, number>;
  totalLabourEstimate: number; delayedJobs: JobCard[]; recentJobs: JobCard[]; upcomingBookings: ServiceBooking[];
}

export interface ApiErrorBody { timestamp?: string; status?: number; error?: string; message?: string; fieldErrors?: Record<string, string>; }

export const FUEL_TYPES: FuelType[] = ['PETROL', 'DIESEL', 'CNG', 'ELECTRIC', 'HYBRID'];
export const BOOKING_STATUSES: BookingStatus[] = ['SCHEDULED', 'CHECKED_IN', 'CONVERTED', 'CANCELLED'];
export const JOB_STATUSES: JobStatus[] = ['OPEN', 'IN_PROGRESS', 'ON_HOLD', 'COMPLETED', 'DELIVERED'];
export const AVAILABILITY_STATUSES: AvailabilityStatus[] = ['AVAILABLE', 'BUSY', 'ON_LEAVE'];

/** Mirrors JobCardService.TRANSITIONS on the backend — keep in sync. */
export const NEXT_JOB_STATUS: Record<JobStatus, JobStatus[]> = {
  OPEN: ['IN_PROGRESS', 'ON_HOLD'],
  IN_PROGRESS: ['ON_HOLD', 'COMPLETED'],
  ON_HOLD: ['IN_PROGRESS'],
  COMPLETED: ['DELIVERED'],
  DELIVERED: [],
};

/** Mirrors ServiceBookingService.TRANSITIONS. */
export const NEXT_BOOKING_STATUS: Record<BookingStatus, BookingStatus[]> = {
  SCHEDULED: ['CHECKED_IN', 'CONVERTED', 'CANCELLED'],
  CHECKED_IN: ['CONVERTED', 'CANCELLED'],
  CONVERTED: [],
  CANCELLED: [],
};

export function statusLabel(s: string): string {
  return s.replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, c => c.toUpperCase());
}
export function inr(n: number | null | undefined): string {
  if (n == null) return '—';
  return '₹' + Number(n).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
export function todayISO(): string { return new Date().toISOString().slice(0, 10); }
