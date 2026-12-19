import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { ApiService, ApiFailure } from '../services/api.service';
import { BookingStatus, NEXT_BOOKING_STATUS, ServiceBooking, Technician, Vehicle, todayISO } from '../models';
import { StatusBadgeComponent } from '../shared/status-badge';
import { ConfirmDialogComponent } from '../shared/confirm-dialog';

@Component({
  selector: 'app-bookings',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, StatusBadgeComponent, ConfirmDialogComponent],
  template: `
    <div class="page-head">
      <div>
        <h1>Service bookings</h1>
        <p class="sub">An appointment for a vehicle. Preferred date cannot be before the booking date. Convert a booking into a job card in one step — the booking then locks to <em>Converted</em>.</p>
      </div>
      <div class="toolbar">
        <div class="search-box"><input class="form-control" placeholder="Search booking № or complaint…" [value]="search()" (input)="onSearch($any($event.target).value)" aria-label="Search bookings"></div>
        <button class="btn-amber" (click)="startAdd()" [disabled]="showForm()">+ New booking</button>
      </div>
    </div>

    @if (error()) { <div class="alert-x error"><span>⚠</span><span>{{ error() }}</span></div> }
    @if (notice()) { <div class="alert-x ok"><span>✓</span><span>{{ notice() }}</span></div> }

    @if (showForm()) {
      <section class="panel amber-top">
        <h2>{{ editingId() ? 'Edit booking' : 'New service booking' }}</h2>
        <p class="hint">New bookings start as <strong>Scheduled</strong>. On edit, only permitted status moves are offered.</p>
        <form [formGroup]="form" (ngSubmit)="save()" novalidate>
          <div class="form-grid">
            <div><label class="flabel" for="bno">Booking number <span class="req">*</span></label>
              <input id="bno" class="form-control" formControlName="bookingNumber" maxlength="30" placeholder="BK1003">
              @if (invalid('bookingNumber')) { <div class="err">{{ msg('bookingNumber', 'Booking number is required and must be unique.') }}</div> }</div>
            <div><label class="flabel" for="bve">Vehicle <span class="req">*</span></label>
              <select id="bve" class="form-select" formControlName="vehicleId">
                <option value="">Select a vehicle…</option>
                @for (v of vehicles(); track v.vehicleId) { <option [value]="v.vehicleId">{{ v.registrationNumber }} — {{ v.make }} {{ v.model }} ({{ v.customerName }})</option> }
              </select>
              @if (vehicles().length === 0) { <div class="help">No vehicles yet — <a routerLink="/vehicles">register one first</a>.</div> }
              @if (invalid('vehicleId')) { <div class="err">{{ msg('vehicleId', 'Select a vehicle.') }}</div> }</div>
            <div><label class="flabel" for="bd1">Booking date <span class="req">*</span></label>
              <input id="bd1" type="date" class="form-control" formControlName="bookingDate">
              @if (invalid('bookingDate')) { <div class="err">{{ msg('bookingDate', 'Booking date is required.') }}</div> }</div>
            <div><label class="flabel" for="bd2">Preferred date <span class="req">*</span></label>
              <input id="bd2" type="date" class="form-control" formControlName="preferredDate">
              @if (dateOrderBad()) { <div class="err">Preferred date cannot be before the booking date.</div> }
              @else if (invalid('preferredDate')) { <div class="err">{{ msg('preferredDate', 'Preferred date is required.') }}</div> }</div>
            <div class="full"><label class="flabel" for="bco">Complaint / work requested <span class="req">*</span></label>
              <textarea id="bco" class="form-control" rows="2" formControlName="complaint" maxlength="500" placeholder="Engine noise, oil change, AC not cooling…"></textarea>
              @if (invalid('complaint')) { <div class="err">{{ msg('complaint', 'Describe the complaint (up to 500 characters).') }}</div> }</div>
            @if (editingId()) {
              <div><label class="flabel" for="bst">Booking status</label>
                <select id="bst" class="form-select" formControlName="bookingStatus">
                  <option [value]="editingStatus()">{{ editingStatus() }} (current)</option>
                  @for (s of allowedNext(editingStatus()); track s) { <option [value]="s">Move to {{ s }}</option> }
                </select>
                <div class="help">Converted and cancelled bookings cannot move further.</div></div>
            }
          </div>
          <div style="display:flex;gap:10px;margin-top:18px;flex-wrap:wrap">
            <button class="btn-primary-x" type="submit" [disabled]="saving() || form.invalid || dateOrderBad()">{{ saving() ? 'Saving…' : (editingId() ? 'Save changes' : 'Create booking') }}</button>
            <button class="btn-ghost" type="button" (click)="cancelForm()">Cancel</button>
          </div>
        </form>
      </section>
    }

    @if (convertFor(); as b) {
      <section class="panel amber-top">
        <h2>Convert {{ b.bookingNumber }} to a job card</h2>
        <p class="hint">Opens the job card for <span class="plate">{{ b.vehicleRegistrationNumber }}</span> ({{ b.customerName }}) — “{{ b.complaint }}”. One job card per booking; this booking becomes <strong>Converted</strong>. Technicians on leave cannot be allocated.</p>
        <form [formGroup]="convertForm" (ngSubmit)="doConvert()" novalidate>
          <div class="form-grid">
            <div><label class="flabel" for="cn">Job card number <span class="req">*</span></label>
              <input id="cn" class="form-control" formControlName="jobCardNumber" maxlength="30" placeholder="JC1002">
              @if (convertInvalid('jobCardNumber')) { <div class="err">{{ msg('jobCardNumber', 'Job card number is required and must be unique.') }}</div> }</div>
            <div><label class="flabel" for="ct">Technician (optional)</label>
              <select id="ct" class="form-select" formControlName="technicianId">
                <option value="">Allocate later</option>
                @for (t of technicians(); track t.technicianId) {
                  <option [value]="t.technicianId" [disabled]="t.availabilityStatus === 'ON_LEAVE'">{{ t.fullName }} — {{ t.skillArea }} ({{ t.availabilityStatus.replace('_',' ') }})</option>
                }
              </select>
              <div class="help">On-leave technicians are disabled here and refused by the backend.</div></div>
            <div><label class="flabel" for="co">Opened date <span class="req">*</span></label>
              <input id="co" type="date" class="form-control" formControlName="openedDate"></div>
            <div><label class="flabel" for="cp">Promised date <span class="req">*</span></label>
              <input id="cp" type="date" class="form-control" formControlName="promisedDate">
              @if (convertDateBad()) { <div class="err">Promised date cannot be before the opened date.</div> }</div>
            <div><label class="flabel" for="ce">Labour estimate (₹) <span class="req">*</span></label>
              <input id="ce" type="number" min="0" step="0.01" class="form-control" formControlName="labourEstimate" placeholder="4500.00">
              @if (convertInvalid('labourEstimate')) { <div class="err">{{ msg('labourEstimate', 'Enter an estimate of 0 or more.') }}</div> }</div>
            <div><label class="flabel" for="cno">Initial service notes</label>
              <input id="cno" class="form-control" formControlName="completionNotes" maxlength="1000" placeholder="Oil change, brake inspection…"></div>
          </div>
          <div style="display:flex;gap:10px;margin-top:18px;flex-wrap:wrap">
            <button class="btn-primary-x" type="submit" [disabled]="saving() || convertForm.invalid || convertDateBad()">{{ saving() ? 'Creating…' : 'Create job card' }}</button>
            <button class="btn-ghost" type="button" (click)="convertFor.set(null)">Not yet</button>
          </div>
        </form>
      </section>
    }

    @if (loading()) { <p><span class="spin"></span>Loading bookings…</p> }
    @else if (rows().length === 0) {
      <div class="empty"><strong>No bookings found</strong>{{ search() ? 'Try a different search.' : 'Create the first booking for a registered vehicle.' }}</div>
    } @else {
      <section class="panel">
        <div style="overflow-x:auto">
        <table class="tbl">
          <thead><tr><th>Booking</th><th>Vehicle</th><th>Customer</th><th>Booked</th><th>Preferred</th><th>Complaint</th><th>Status</th><th></th></tr></thead>
          <tbody>
            @for (b of rows(); track b.bookingId) {
              <tr>
                <td class="code">{{ b.bookingNumber }}</td>
                <td><span class="plate">{{ b.vehicleRegistrationNumber }}</span></td>
                <td>{{ b.customerName }}</td>
                <td>{{ b.bookingDate }}</td><td>{{ b.preferredDate }}</td>
                <td style="max-width:280px">{{ b.complaint }}</td>
                <td><app-status-badge [status]="b.bookingStatus" /></td>
                <td class="row-actions">
                  @if (b.bookingStatus !== 'CONVERTED' && b.bookingStatus !== 'CANCELLED') {
                    <button class="btn-icon" (click)="startConvert(b)">Create job card</button>
                  }
                  <button class="btn-icon" (click)="startEdit(b)">Edit</button>
                  <button class="btn-icon danger" (click)="askDelete(b)">Delete</button>
                </td>
              </tr>
            }
          </tbody>
        </table>
        </div>
      </section>
    }

    @if (pendingDelete(); as b) {
      <app-confirm-dialog title="Delete booking?" [message]="'Delete booking ' + b.bookingNumber + '? The backend refuses if a job card is linked to it.'"
        confirmLabel="Delete booking" (confirm)="doDelete()" (cancel)="pendingDelete.set(null)" />
    }
  `,
})
export class BookingsComponent implements OnInit {
  private api = inject(ApiService);
  private fb = inject(FormBuilder);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  rows = signal<ServiceBooking[]>([]);
  vehicles = signal<Vehicle[]>([]);
  technicians = signal<Technician[]>([]);
  loading = signal(true); saving = signal(false);
  error = signal(''); notice = signal('');
  search = signal('');
  pendingDelete = signal<ServiceBooking | null>(null);
  editingId = signal<number | null>(null);
  editingStatus = signal<BookingStatus>('SCHEDULED');
  showForm = signal(false);
  convertFor = signal<ServiceBooking | null>(null);
  serverErrors = signal<Record<string, string>>({});
  private timer?: ReturnType<typeof setTimeout>;

  form = this.fb.nonNullable.group({
    bookingNumber: ['', [Validators.required, Validators.maxLength(30)]],
    vehicleId: ['', Validators.required],
    bookingDate: ['', Validators.required],
    preferredDate: ['', Validators.required],
    complaint: ['', [Validators.required, Validators.maxLength(500)]],
    bookingStatus: ['SCHEDULED' as BookingStatus],
  });

  convertForm = this.fb.nonNullable.group({
    jobCardNumber: ['', [Validators.required, Validators.maxLength(30)]],
    technicianId: [''],
    openedDate: [todayISO(), Validators.required],
    promisedDate: [todayISO(), Validators.required],
    labourEstimate: ['', [Validators.required, Validators.min(0)]],
    completionNotes: [''],
  });

  ngOnInit(): void {
    forkJoin({ v: this.api.vehicles(), t: this.api.technicians() }).subscribe({
      next: r => { this.vehicles.set(r.v); this.technicians.set(r.t); },
      error: () => undefined,
    });
    const vid = this.route.snapshot.queryParamMap.get('vehicleId');
    if (vid) {
      this.api.bookings().subscribe({
        next: all => { this.rows.set(all.filter(b => String(b.vehicleId) === vid)); this.loading.set(false); },
        error: (e: ApiFailure) => { this.error.set(e.message); this.loading.set(false); },
      });
    } else this.load('');
  }
  load(search: string): void {
    this.loading.set(true);
    this.api.bookings(search).subscribe({
      next: r => { this.rows.set(r); this.loading.set(false); },
      error: (e: ApiFailure) => { this.error.set(e.message); this.loading.set(false); },
    });
  }
  onSearch(v: string): void {
    this.search.set(v); this.error.set('');
    clearTimeout(this.timer); this.timer = setTimeout(() => this.load(v), 300);
  }
  allowedNext(s: BookingStatus): BookingStatus[] { return NEXT_BOOKING_STATUS[s] ?? []; }
  dateOrderBad(): boolean {
    const a = this.form.value.bookingDate, b = this.form.value.preferredDate;
    return !!a && !!b && b < a;
  }
  invalid(name: string): boolean { const f = this.form.get(name); return !!f && f.invalid && (f.touched || f.dirty); }
  convertInvalid(name: string): boolean { const f = this.convertForm.get(name); return !!f && f.invalid && (f.touched || f.dirty); }
  convertDateBad(): boolean {
    const a = this.convertForm.value.openedDate, b = this.convertForm.value.promisedDate;
    return !!a && !!b && b < a;
  }
  msg(name: string, fallback: string): string { return this.serverErrors()[name] ?? fallback; }

  startAdd(): void {
    this.editingId.set(null); this.showForm.set(true); this.error.set(''); this.serverErrors.set({});
    this.convertFor.set(null);
    this.form.reset({ bookingStatus: 'SCHEDULED' as BookingStatus });
    this.form.patchValue({ bookingDate: todayISO(), preferredDate: todayISO() });
    const vid = this.route.snapshot.queryParamMap.get('vehicleId');
    if (vid) this.form.patchValue({ vehicleId: vid });
  }
  startEdit(b: ServiceBooking): void {
    this.editingId.set(b.bookingId); this.editingStatus.set(b.bookingStatus);
    this.showForm.set(true); this.error.set(''); this.serverErrors.set({}); this.convertFor.set(null);
    this.form.setValue({
      bookingNumber: b.bookingNumber, vehicleId: String(b.vehicleId), bookingDate: b.bookingDate,
      preferredDate: b.preferredDate, complaint: b.complaint, bookingStatus: b.bookingStatus,
    });
  }
  cancelForm(): void { this.showForm.set(false); this.editingId.set(null); this.form.reset(); }

  save(): void {
    this.form.markAllAsTouched(); this.serverErrors.set({});
    if (this.form.invalid || this.dateOrderBad()) return;
    this.saving.set(true); this.error.set('');
    const g = this.form.getRawValue();
    const payload = {
      bookingNumber: g.bookingNumber, vehicleId: Number(g.vehicleId), bookingDate: g.bookingDate,
      preferredDate: g.preferredDate, complaint: g.complaint,
      bookingStatus: (this.editingId() ? g.bookingStatus : 'SCHEDULED') as BookingStatus,
    };
    const done = (m: string) => { this.saving.set(false); this.notice.set(m); this.cancelForm(); this.load(this.search()); };
    const fail = (e: ApiFailure) => {
      this.saving.set(false); this.serverErrors.set(e.fieldErrors);
      this.error.set(e.message + (Object.keys(e.fieldErrors).length ? ' — check the highlighted fields.' : ''));
      Object.keys(e.fieldErrors).forEach(k => this.form.get(k)?.setErrors({ server: e.fieldErrors[k] }));
    };
    if (this.editingId()) this.api.updateBooking(this.editingId()!, payload).subscribe({ next: () => done('Booking updated.'), error: fail });
    else this.api.createBooking(payload).subscribe({ next: () => done(`Booking ${payload.bookingNumber} created as Scheduled.`), error: fail });
  }

  startConvert(b: ServiceBooking): void {
    this.convertFor.set(b); this.showForm.set(false); this.error.set(''); this.serverErrors.set({}); this.notice.set('');
    this.convertForm.reset({
      technicianId: '', openedDate: todayISO(), promisedDate: b.preferredDate,
      labourEstimate: '', completionNotes: b.complaint,
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  doConvert(): void {
    const b = this.convertFor(); if (!b) return;
    this.convertForm.markAllAsTouched(); this.serverErrors.set({});
    if (this.convertForm.invalid || this.convertDateBad()) return;
    this.saving.set(true); this.error.set('');
    const g = this.convertForm.getRawValue();
    this.api.createJobCard({
      jobCardNumber: g.jobCardNumber, bookingId: b.bookingId,
      technicianId: g.technicianId ? Number(g.technicianId) : null,
      openedDate: g.openedDate, promisedDate: g.promisedDate,
      labourEstimate: Number(g.labourEstimate), jobStatus: 'OPEN', completionNotes: g.completionNotes,
    }).subscribe({
      next: jc => {
        this.saving.set(false);
        this.router.navigate(['/job-cards', jc.jobCardId]);
      },
      error: (e: ApiFailure) => {
        this.saving.set(false); this.serverErrors.set(e.fieldErrors);
        this.error.set(e.message + (Object.keys(e.fieldErrors).length ? ' — check the highlighted fields.' : ''));
        Object.keys(e.fieldErrors).forEach(k => this.convertForm.get(k)?.setErrors({ server: e.fieldErrors[k] }));
      },
    });
  }

  askDelete(b: ServiceBooking): void { this.pendingDelete.set(b); }
  doDelete(): void {
    const b = this.pendingDelete(); if (!b) return;
    this.api.deleteBooking(b.bookingId).subscribe({
      next: () => { this.pendingDelete.set(null); this.notice.set(`Booking ${b.bookingNumber} deleted.`); this.load(this.search()); },
      error: (e: ApiFailure) => { this.pendingDelete.set(null); this.error.set(e.message); },
    });
  }
}
