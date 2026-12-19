import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import {
  ApiErrorBody, BookingRequest, Customer, CustomerRequest, DashboardSummary,
  JobCard, JobCardRequest, ServiceBooking, Technician, TechnicianRequest,
  Vehicle, VehicleRequest,
} from '../models';

const BASE = 'http://localhost:8080/api';

export interface ApiFailure { message: string; fieldErrors: Record<string, string>; status: number; }

/** Single HttpClient gateway for every endpoint (PDF §3). Normalises the backend
 *  JSON error shape {timestamp,status,error,message,fieldErrors} for the UI. */
@Injectable({ providedIn: 'root' })
export class ApiService {
  private http = inject(HttpClient);

  private handle(err: HttpErrorResponse): Observable<never> {
    const body = err.error as ApiErrorBody | null;
    const failure: ApiFailure = err.status === 0
      ? { message: 'Cannot reach the backend on port 8080. Start it with ./run-backend.sh, then retry.', fieldErrors: {}, status: 0 }
      : {
          message: body?.message || err.message || 'Request failed',
          fieldErrors: body?.fieldErrors ?? {},
          status: err.status,
        };
    return throwError(() => failure);
  }

  private get<T>(path: string, search?: string): Observable<T> {
    const params = search?.trim() ? new HttpParams().set('search', search.trim()) : undefined;
    return this.http.get<T>(`${BASE}${path}`, { params }).pipe(catchError(e => this.handle(e)));
  }
  private post<T>(path: string, body: unknown): Observable<T> {
    return this.http.post<T>(`${BASE}${path}`, body).pipe(catchError(e => this.handle(e)));
  }
  private put<T>(path: string, body: unknown): Observable<T> {
    return this.http.put<T>(`${BASE}${path}`, body).pipe(catchError(e => this.handle(e)));
  }
  private del(path: string): Observable<void> {
    return this.http.delete<void>(`${BASE}${path}`).pipe(catchError(e => this.handle(e)));
  }

  dashboard(): Observable<DashboardSummary> { return this.get('/dashboard/summary'); }

  customers(search?: string): Observable<Customer[]> { return this.get('/customers', search); }
  customer(id: number): Observable<Customer> { return this.get(`/customers/${id}`); }
  createCustomer(r: CustomerRequest): Observable<Customer> { return this.post('/customers', r); }
  updateCustomer(id: number, r: CustomerRequest): Observable<Customer> { return this.put(`/customers/${id}`, r); }
  deleteCustomer(id: number): Observable<void> { return this.del(`/customers/${id}`); }

  vehicles(search?: string): Observable<Vehicle[]> { return this.get('/vehicles', search); }
  vehicle(id: number): Observable<Vehicle> { return this.get(`/vehicles/${id}`); }
  createVehicle(r: VehicleRequest): Observable<Vehicle> { return this.post('/vehicles', r); }
  updateVehicle(id: number, r: VehicleRequest): Observable<Vehicle> { return this.put(`/vehicles/${id}`, r); }
  deleteVehicle(id: number): Observable<void> { return this.del(`/vehicles/${id}`); }

  bookings(search?: string): Observable<ServiceBooking[]> { return this.get('/service-bookings', search); }
  booking(id: number): Observable<ServiceBooking> { return this.get(`/service-bookings/${id}`); }
  createBooking(r: BookingRequest): Observable<ServiceBooking> { return this.post('/service-bookings', r); }
  updateBooking(id: number, r: BookingRequest): Observable<ServiceBooking> { return this.put(`/service-bookings/${id}`, r); }
  deleteBooking(id: number): Observable<void> { return this.del(`/service-bookings/${id}`); }

  technicians(search?: string): Observable<Technician[]> { return this.get('/technicians', search); }
  technician(id: number): Observable<Technician> { return this.get(`/technicians/${id}`); }
  createTechnician(r: TechnicianRequest): Observable<Technician> { return this.post('/technicians', r); }
  updateTechnician(id: number, r: TechnicianRequest): Observable<Technician> { return this.put(`/technicians/${id}`, r); }
  deleteTechnician(id: number): Observable<void> { return this.del(`/technicians/${id}`); }

  jobCards(search?: string): Observable<JobCard[]> { return this.get('/job-cards', search); }
  jobCard(id: number): Observable<JobCard> { return this.get(`/job-cards/${id}`); }
  createJobCard(r: JobCardRequest): Observable<JobCard> { return this.post('/job-cards', r); }
  updateJobCard(id: number, r: JobCardRequest): Observable<JobCard> { return this.put(`/job-cards/${id}`, r); }
  deleteJobCard(id: number): Observable<void> { return this.del(`/job-cards/${id}`); }
}
