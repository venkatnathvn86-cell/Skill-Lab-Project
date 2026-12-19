import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ApiService, ApiFailure } from '../services/api.service';
import { Customer, FUEL_TYPES, Vehicle } from '../models';
import { ConfirmDialogComponent } from '../shared/confirm-dialog';

@Component({
  selector: 'app-vehicles',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, ConfirmDialogComponent],
  template: `
    <div class="page-head">
      <div>
        <h1>Vehicles</h1>
        <p class="sub">Every vehicle belongs to a customer. Registration numbers are unique — the backend rejects duplicates with 409.</p>
      </div>
      <div class="toolbar">
        <div class="search-box"><input class="form-control" placeholder="Search plate, make…" [value]="search()" (input)="onSearch($any($event.target).value)" aria-label="Search vehicles"></div>
        <button class="btn-amber" (click)="startAdd()" [disabled]="showForm()">+ Add vehicle</button>
      </div>
    </div>

    @if (error()) { <div class="alert-x error"><span>⚠</span><span>{{ error() }}</span></div> }
    @if (notice()) { <div class="alert-x ok"><span>✓</span><span>{{ notice() }}</span></div> }

    @if (showForm()) {
      <section class="panel amber-top">
        <h2>{{ editingId() ? 'Edit vehicle' : 'Register vehicle' }}</h2>
        <p class="hint">Year must be 1980–2100 and the odometer cannot be negative.</p>
        <form [formGroup]="form" (ngSubmit)="save()" novalidate>
          <div class="form-grid">
            <div><label class="flabel" for="vcu">Owner (customer) <span class="req">*</span></label>
              <select id="vcu" class="form-select" formControlName="customerId">
                <option value="">Select a customer…</option>
                @for (c of customers(); track c.customerId) { <option [value]="c.customerId">{{ c.fullName }} ({{ c.customerCode }})</option> }
              </select>
              @if (customers().length === 0) { <div class="help">No customers yet — <a routerLink="/customers">register one first</a>.</div> }
              @if (invalid('customerId')) { <div class="err">{{ msg('customerId', 'Select the owning customer.') }}</div> }</div>
            <div><label class="flabel" for="vreg">Registration number <span class="req">*</span></label>
              <input id="vreg" class="form-control" formControlName="registrationNumber" maxlength="20" placeholder="KA05AB1234" style="text-transform:uppercase">
              @if (invalid('registrationNumber')) { <div class="err">{{ msg('registrationNumber', 'Registration number is required, up to 20 characters.') }}</div> }
              <div class="help">Stored uppercase. Must be unique.</div></div>
            <div><label class="flabel" for="vmk">Make <span class="req">*</span></label>
              <input id="vmk" class="form-control" formControlName="make" maxlength="50" placeholder="Maruti / Hyundai / Tata">
              @if (invalid('make')) { <div class="err">{{ msg('make', 'Make is required.') }}</div> }</div>
            <div><label class="flabel" for="vmo">Model <span class="req">*</span></label>
              <input id="vmo" class="form-control" formControlName="model" maxlength="50" placeholder="Swift / Creta / Nexon">
              @if (invalid('model')) { <div class="err">{{ msg('model', 'Model is required.') }}</div> }</div>
            <div><label class="flabel" for="vyr">Year <span class="req">*</span></label>
              <input id="vyr" type="number" class="form-control" formControlName="year" min="1980" max="2100" placeholder="2022">
              @if (invalid('year')) { <div class="err">{{ msg('year', 'Enter a year between 1980 and 2100.') }}</div> }</div>
            <div><label class="flabel" for="vfu">Fuel type <span class="req">*</span></label>
              <select id="vfu" class="form-select" formControlName="fuelType">
                <option value="">Select fuel…</option>
                @for (f of fuels; track f) { <option [value]="f">{{ f }}</option> }
              </select>
              @if (invalid('fuelType')) { <div class="err">{{ msg('fuelType', 'Select a fuel type.') }}</div> }</div>
            <div><label class="flabel" for="vod">Odometer reading (km) <span class="req">*</span></label>
              <input id="vod" type="number" min="0" class="form-control" formControlName="odometerReading" placeholder="45200">
              @if (invalid('odometerReading')) { <div class="err">{{ msg('odometerReading', 'Odometer must be 0 or more.') }}</div> }</div>
          </div>
          <div style="display:flex;gap:10px;margin-top:18px;flex-wrap:wrap">
            <button class="btn-primary-x" type="submit" [disabled]="saving() || form.invalid">{{ saving() ? 'Saving…' : (editingId() ? 'Save changes' : 'Register vehicle') }}</button>
            <button class="btn-ghost" type="button" (click)="cancelForm()">Cancel</button>
          </div>
        </form>
      </section>
    }

    @if (focusedCustomer()) { <div class="alert-x info"><span>i</span><span>Showing vehicles only — use search to clear this filter.</span></div> }
    @if (loading()) { <p><span class="spin"></span>Loading vehicles…</p> }
    @else if (rows().length === 0) {
      <div class="empty"><strong>No vehicles found</strong>{{ search() ? 'Try a different search.' : 'Register a vehicle for a customer to get started.' }}</div>
    } @else {
      <section class="panel">
        <div style="overflow-x:auto">
        <table class="tbl">
          <thead><tr><th>Registration</th><th>Make &amp; model</th><th>Year</th><th>Fuel</th><th>Owner</th><th>Odometer</th><th></th></tr></thead>
          <tbody>
            @for (v of rows(); track v.vehicleId) {
              <tr>
                <td><span class="plate">{{ v.registrationNumber }}</span></td>
                <td><strong>{{ v.make }} {{ v.model }}</strong></td>
                <td>{{ v.year }}</td><td>{{ v.fuelType }}</td>
                <td>{{ v.customerName }}</td>
                <td>{{ v.odometerReading.toLocaleString('en-IN') }} km</td>
                <td class="row-actions">
                  <button class="btn-icon" (click)="startEdit(v)">Edit</button>
                  <a class="btn-icon" [routerLink]="['/bookings']" [queryParams]="{ vehicleId: v.vehicleId }">Book in</a>
                  <button class="btn-icon danger" (click)="askDelete(v)">Delete</button>
                </td>
              </tr>
            }
          </tbody>
        </table>
        </div>
      </section>
    }

    @if (pendingDelete(); as v) {
      <app-confirm-dialog title="Delete vehicle?" [message]="'Delete ' + v.make + ' ' + v.model + ' (' + v.registrationNumber + ')? The backend refuses if bookings are linked to it.'"
        confirmLabel="Delete vehicle" (confirm)="doDelete()" (cancel)="pendingDelete.set(null)" />
    }
  `,
})
export class VehiclesComponent implements OnInit {
  private api = inject(ApiService);
  private fb = inject(FormBuilder);
  private route = inject(ActivatedRoute);
  rows = signal<Vehicle[]>([]);
  customers = signal<Customer[]>([]);
  loading = signal(true); saving = signal(false);
  error = signal(''); notice = signal('');
  search = signal(''); focusedCustomer = signal('');
  pendingDelete = signal<Vehicle | null>(null);
  editingId = signal<number | null>(null);
  showForm = signal(false);
  serverErrors = signal<Record<string, string>>({});
  fuels = FUEL_TYPES;
  private timer?: ReturnType<typeof setTimeout>;

  form = this.fb.nonNullable.group({
    registrationNumber: ['', [Validators.required, Validators.maxLength(20)]],
    make: ['', [Validators.required, Validators.maxLength(50)]],
    model: ['', [Validators.required, Validators.maxLength(50)]],
    year: ['', [Validators.required, Validators.pattern(/^\d{4}$/), Validators.min(1980), Validators.max(2100)]],
    fuelType: ['', Validators.required],
    customerId: ['', Validators.required],
    odometerReading: ['', [Validators.required, Validators.min(0)]],
  });

  ngOnInit(): void {
    this.api.customers().subscribe({ next: c => this.customers.set(c), error: () => this.customers.set([]) });
    const cid = this.route.snapshot.queryParamMap.get('customerId');
    if (cid) {
      this.focusedCustomer.set(cid);
      this.api.vehicles().subscribe({
        next: all => { const f = all.filter(v => String(v.customerId) === cid); const c = f[0]; if (c) this.focusedCustomer.set(c.customerName); this.rows.set(f); this.loading.set(false); },
        error: (e: ApiFailure) => { this.error.set(e.message); this.loading.set(false); },
      });
    } else this.load('');
  }
  load(search: string): void {
    this.loading.set(true);
    this.api.vehicles(search).subscribe({
      next: r => { this.rows.set(r); this.loading.set(false); },
      error: (e: ApiFailure) => { this.error.set(e.message); this.loading.set(false); },
    });
  }
  onSearch(v: string): void {
    this.search.set(v); this.focusedCustomer.set(''); this.error.set('');
    clearTimeout(this.timer); this.timer = setTimeout(() => this.load(v), 300);
  }
  startAdd(): void {
    this.editingId.set(null); this.showForm.set(true); this.error.set(''); this.serverErrors.set({});
    this.form.reset();
    const cid = this.route.snapshot.queryParamMap.get('customerId');
    if (cid) this.form.patchValue({ customerId: cid });
  }
  startEdit(v: Vehicle): void {
    this.editingId.set(v.vehicleId); this.showForm.set(true); this.error.set(''); this.serverErrors.set({});
    this.form.setValue({
      registrationNumber: v.registrationNumber, make: v.make, model: v.model, year: String(v.year),
      fuelType: v.fuelType, customerId: String(v.customerId), odometerReading: String(v.odometerReading),
    });
  }
  cancelForm(): void { this.showForm.set(false); this.editingId.set(null); this.form.reset(); }
  invalid(name: string): boolean { const f = this.form.get(name); return !!f && f.invalid && (f.touched || f.dirty); }
  msg(name: string, fallback: string): string { return this.serverErrors()[name] ?? fallback; }
  askDelete(v: Vehicle): void { this.pendingDelete.set(v); }

  save(): void {
    this.form.markAllAsTouched(); this.serverErrors.set({});
    if (this.form.invalid) return;
    this.saving.set(true); this.error.set('');
    const g = this.form.getRawValue();
    const payload = {
      registrationNumber: g.registrationNumber.trim().toUpperCase(), make: g.make, model: g.model,
      year: Number(g.year), fuelType: g.fuelType as Vehicle['fuelType'], customerId: Number(g.customerId),
      odometerReading: Number(g.odometerReading),
    };
    const done = (m: string) => { this.saving.set(false); this.notice.set(m); this.cancelForm(); this.load(this.search()); };
    const fail = (e: ApiFailure) => {
      this.saving.set(false); this.serverErrors.set(e.fieldErrors);
      this.error.set(e.message + (Object.keys(e.fieldErrors).length ? ' — check the highlighted fields.' : ''));
      Object.keys(e.fieldErrors).forEach(k => this.form.get(k)?.setErrors({ server: e.fieldErrors[k] }));
    };
    if (this.editingId()) this.api.updateVehicle(this.editingId()!, payload).subscribe({ next: () => done('Vehicle updated.'), error: fail });
    else this.api.createVehicle(payload).subscribe({ next: () => done(`Vehicle ${payload.registrationNumber} registered.`), error: fail });
  }
  doDelete(): void {
    const v = this.pendingDelete(); if (!v) return;
    this.api.deleteVehicle(v.vehicleId).subscribe({
      next: () => { this.pendingDelete.set(null); this.notice.set(`Vehicle ${v.registrationNumber} deleted.`); this.load(this.search()); },
      error: (e: ApiFailure) => { this.pendingDelete.set(null); this.error.set(e.message); },
    });
  }
}
