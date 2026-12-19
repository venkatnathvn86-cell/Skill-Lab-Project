import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService, ApiFailure } from '../services/api.service';
import { Customer } from '../models';
import { ConfirmDialogComponent } from '../shared/confirm-dialog';

@Component({
  selector: 'app-customers',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, ConfirmDialogComponent],
  template: `
    <div class="page-head">
      <div>
        <h1>Customers</h1>
        <p class="sub">Who owns the vehicles in the workshop. A customer with linked vehicles cannot be deleted — the backend will refuse and tell you why.</p>
      </div>
      <div class="toolbar">
        <div class="search-box"><input class="form-control" placeholder="Search name or code…" [value]="search()" (input)="onSearch($any($event.target).value)" aria-label="Search customers"></div>
        <button class="btn-amber" (click)="startAdd()" [disabled]="showForm()">+ Add customer</button>
      </div>
    </div>

    @if (error()) { <div class="alert-x error"><span>⚠</span><span>{{ error() }}</span></div> }
    @if (notice()) { <div class="alert-x ok"><span>✓</span><span>{{ notice() }}</span></div> }

    @if (showForm()) {
      <section class="panel amber-top">
        <h2>{{ editingId() ? 'Edit customer' : 'Register customer' }}</h2>
        <p class="hint">Customer code must be unique (e.g. CUST003). Phone: 10–20 digits, spaces, + or – allowed.</p>
        <form [formGroup]="form" (ngSubmit)="save()" novalidate>
          <div class="form-grid">
            <div><label class="flabel" for="cc">Customer code <span class="req">*</span></label>
              <input id="cc" class="form-control" formControlName="customerCode" maxlength="30" placeholder="CUST003">
              @if (invalid('customerCode')) { <div class="err">{{ msg('customerCode', 'Customer code is required, up to 30 characters.') }}</div> }</div>
            <div><label class="flabel" for="fn">Full name <span class="req">*</span></label>
              <input id="fn" class="form-control" formControlName="fullName" maxlength="100" placeholder="e.g. Ananya Rao">
              @if (invalid('fullName')) { <div class="err">{{ msg('fullName', 'Full name is required.') }}</div> }</div>
            <div><label class="flabel" for="ph">Phone <span class="req">*</span></label>
              <input id="ph" class="form-control" formControlName="phone" placeholder="9876543210">
              @if (invalid('phone')) { <div class="err">{{ msg('phone', 'Enter a phone of 10–20 characters (digits, spaces, +, –).') }}</div> }</div>
            <div><label class="flabel" for="em">Email <span class="req">*</span></label>
              <input id="em" type="email" class="form-control" formControlName="email" placeholder="name@example.com">
              @if (invalid('email')) { <div class="err">{{ msg('email', 'Enter a valid email address.') }}</div> }</div>
            <div class="full"><label class="flabel" for="ad">Address</label>
              <textarea id="ad" class="form-control" rows="2" formControlName="address" maxlength="255" placeholder="Street, area, city"></textarea>
              @if (invalid('address')) { <div class="err">Address is too long (max 255 characters).</div> }</div>
          </div>
          <div style="display:flex;gap:10px;margin-top:18px;flex-wrap:wrap">
            <button class="btn-primary-x" type="submit" [disabled]="saving() || form.invalid">{{ saving() ? 'Saving…' : (editingId() ? 'Save changes' : 'Register customer') }}</button>
            <button class="btn-ghost" type="button" (click)="cancelForm()">Cancel</button>
          </div>
        </form>
      </section>
    }

    @if (loading()) { <p><span class="spin"></span>Loading customers…</p> }
    @else if (rows().length === 0) {
      <div class="empty"><strong>No customers found</strong>{{ search() ? 'Try a different search, or register the customer with “Add customer”.' : 'Register your first customer to start the lane.' }}</div>
    } @else {
      <section class="panel">
        <div style="overflow-x:auto">
        <table class="tbl">
          <thead><tr><th>Code</th><th>Customer</th><th>Phone</th><th>Email</th><th>Address</th><th></th></tr></thead>
          <tbody>
            @for (c of rows(); track c.customerId) {
              <tr>
                <td class="code">{{ c.customerCode }}</td>
                <td><strong>{{ c.fullName }}</strong>
                  @if (selected()?.customerId === c.customerId) {
                    <div class="help">Customer {{ c.customerCode }} — register their vehicle from the Vehicles page, then book it in.</div>
                  }
                </td>
                <td>{{ c.phone }}</td><td>{{ c.email }}</td><td>{{ c.address ?? '—' }}</td>
                <td class="row-actions">
                  <button class="btn-icon" (click)="select(c)">Details</button>
                  <button class="btn-icon" (click)="startEdit(c)">Edit</button>
                  <a class="btn-icon" [routerLink]="['/vehicles']" [queryParams]="{ customerId: c.customerId }">Vehicles</a>
                  <button class="btn-icon danger" (click)="askDelete(c)">Delete</button>
                </td>
              </tr>
            }
          </tbody>
        </table>
        </div>
      </section>
    }

    @if (pendingDelete(); as c) {
      <app-confirm-dialog title="Delete customer?" [message]="'Delete ' + c.fullName + ' (' + c.customerCode + ')? This is refused by the backend if vehicles are still linked to them.'"
        confirmLabel="Delete customer" (confirm)="doDelete()" (cancel)="pendingDelete.set(null)" />
    }
  `,
})
export class CustomersComponent implements OnInit {
  private api = inject(ApiService);
  private fb = inject(FormBuilder);
  rows = signal<Customer[]>([]);
  loading = signal(true);
  saving = signal(false);
  error = signal(''); notice = signal('');
  search = signal('');
  selected = signal<Customer | null>(null);
  pendingDelete = signal<Customer | null>(null);
  editingId = signal<number | null>(null);
  showForm = signal(false);
  private searchTimer?: ReturnType<typeof setTimeout>;

  form = this.fb.nonNullable.group({
    customerCode: ['', [Validators.required, Validators.maxLength(30)]],
    fullName: ['', [Validators.required, Validators.maxLength(100)]],
    phone: ['', [Validators.required, Validators.pattern(/^[0-9+ -]{10,20}$/)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(120)]],
    address: ['', [Validators.maxLength(255)]],
  });

  ngOnInit(): void { this.load(''); }

  load(search: string): void {
    this.loading.set(true);
    this.api.customers(search).subscribe({
      next: r => { this.rows.set(r); this.loading.set(false); },
      error: (e: ApiFailure) => { this.error.set(e.message); this.loading.set(false); },
    });
  }
  onSearch(v: string): void {
    this.search.set(v); this.error.set('');
    clearTimeout(this.searchTimer);
    this.searchTimer = setTimeout(() => this.load(v), 300);
  }
  select(c: Customer): void { this.selected.set(this.selected()?.customerId === c.customerId ? null : c); }
  askDelete(c: Customer): void { this.pendingDelete.set(c); }

  startAdd(): void { this.editingId.set(null); this.form.reset(); this.showForm.set(true); this.error.set(''); }
  startEdit(c: Customer): void {
    this.editingId.set(c.customerId); this.showForm.set(true); this.error.set('');
    this.form.setValue({ customerCode: c.customerCode, fullName: c.fullName, phone: c.phone, email: c.email, address: c.address ?? '' });
  }
  cancelForm(): void { this.showForm.set(false); this.editingId.set(null); this.form.reset(); }

  invalid(name: string): boolean { const f = this.form.get(name); return !!f && f.invalid && (f.touched || f.dirty); }
  msg(name: string, fallback: string): string {
    const server = this.serverErrors()[name];
    return server ?? fallback;
  }
  serverErrors = signal<Record<string, string>>({});

  save(): void {
    this.form.markAllAsTouched(); this.serverErrors.set({});
    if (this.form.invalid) return;
    this.saving.set(true); this.error.set('');
    const payload = this.form.getRawValue();
    const done = (okMsg: string) => {
      this.saving.set(false); this.notice.set(okMsg); this.cancelForm(); this.load(this.search());
    };
    const fail = (e: ApiFailure) => {
      this.saving.set(false);
      this.serverErrors.set(e.fieldErrors);
      this.error.set(e.message + (Object.keys(e.fieldErrors).length ? ' — check the highlighted fields.' : ''));
      Object.keys(e.fieldErrors).forEach(k => this.form.get(k)?.setErrors({ server: e.fieldErrors[k] }));
    };
    if (this.editingId()) this.api.updateCustomer(this.editingId()!, payload).subscribe({ next: () => done('Customer updated.'), error: fail });
    else this.api.createCustomer(payload).subscribe({ next: () => done('Customer registered.'), error: fail });
  }

  doDelete(): void {
    const c = this.pendingDelete(); if (!c) return;
    this.api.deleteCustomer(c.customerId).subscribe({
      next: () => { this.pendingDelete.set(null); this.notice.set(`Customer ${c.customerCode} deleted.`); this.load(this.search()); },
      error: (e: ApiFailure) => { this.pendingDelete.set(null); this.error.set(e.message); },
    });
  }
}
