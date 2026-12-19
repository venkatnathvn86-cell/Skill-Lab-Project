import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ApiService, ApiFailure } from '../services/api.service';
import { AVAILABILITY_STATUSES, Technician } from '../models';
import { StatusBadgeComponent } from '../shared/status-badge';
import { ConfirmDialogComponent } from '../shared/confirm-dialog';

@Component({
  selector: 'app-technicians',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, StatusBadgeComponent, ConfirmDialogComponent],
  template: `
    <div class="page-head">
      <div>
        <h1>Technicians</h1>
        <p class="sub">The workshop directory. A technician <strong>on leave</strong> cannot be allocated to a job card — they're disabled in the allocation pickers and refused by the backend. A technician on existing job cards cannot be deleted.</p>
      </div>
      <div class="toolbar">
        <div class="search-box"><input class="form-control" placeholder="Search name or skill…" [value]="search()" (input)="onSearch($any($event.target).value)" aria-label="Search technicians"></div>
        <button class="btn-amber" (click)="startAdd()" [disabled]="showForm()">+ Add technician</button>
      </div>
    </div>

    @if (error()) { <div class="alert-x error"><span>⚠</span><span>{{ error() }}</span></div> }
    @if (notice()) { <div class="alert-x ok"><span>✓</span><span>{{ notice() }}</span></div> }

    @if (showForm()) {
      <section class="panel amber-top">
        <h2>{{ editingId() ? 'Edit technician' : 'Add technician' }}</h2>
        <p class="hint">Technician code must be unique (e.g. TECH003).</p>
        <form [formGroup]="form" (ngSubmit)="save()" novalidate>
          <div class="form-grid">
            <div><label class="flabel" for="tco">Technician code <span class="req">*</span></label>
              <input id="tco" class="form-control" formControlName="technicianCode" maxlength="30" placeholder="TECH003">
              @if (invalid('technicianCode')) { <div class="err">{{ msg('technicianCode', 'Technician code is required and must be unique.') }}</div> }</div>
            <div><label class="flabel" for="tfn">Full name <span class="req">*</span></label>
              <input id="tfn" class="form-control" formControlName="fullName" maxlength="100" placeholder="e.g. Karthick R">
              @if (invalid('fullName')) { <div class="err">{{ msg('fullName', 'Full name is required.') }}</div> }</div>
            <div><label class="flabel" for="tsk">Skill area <span class="req">*</span></label>
              <input id="tsk" class="form-control" formControlName="skillArea" maxlength="80" placeholder="Engine / Electrical / AC / Brakes">
              @if (invalid('skillArea')) { <div class="err">{{ msg('skillArea', 'Skill area is required.') }}</div> }</div>
            <div><label class="flabel" for="tph">Phone <span class="req">*</span></label>
              <input id="tph" class="form-control" formControlName="phone" placeholder="9900011223">
              @if (invalid('phone')) { <div class="err">{{ msg('phone', 'Enter a phone of 10–20 characters (digits, spaces, +, –).') }}</div> }</div>
            <div><label class="flabel" for="tav">Availability <span class="req">*</span></label>
              <select id="tav" class="form-select" formControlName="availabilityStatus">
                <option value="">Select availability…</option>
                @for (s of statuses; track s) { <option [value]="s">{{ s.replace('_',' ') }}</option> }
              </select>
              @if (invalid('availabilityStatus')) { <div class="err">{{ msg('availabilityStatus', 'Select availability.') }}</div> }</div>
          </div>
          <div style="display:flex;gap:10px;margin-top:18px;flex-wrap:wrap">
            <button class="btn-primary-x" type="submit" [disabled]="saving() || form.invalid">{{ saving() ? 'Saving…' : (editingId() ? 'Save changes' : 'Add technician') }}</button>
            <button class="btn-ghost" type="button" (click)="cancelForm()">Cancel</button>
          </div>
        </form>
      </section>
    }

    @if (loading()) { <p><span class="spin"></span>Loading technicians…</p> }
    @else if (rows().length === 0) {
      <div class="empty"><strong>No technicians found</strong>{{ search() ? 'Try a different search.' : 'Add the first technician so job cards can be allocated.' }}</div>
    } @else {
      <section class="panel">
        <div style="overflow-x:auto">
        <table class="tbl">
          <thead><tr><th>Code</th><th>Technician</th><th>Skill area</th><th>Phone</th><th>Availability</th><th></th></tr></thead>
          <tbody>
            @for (t of rows(); track t.technicianId) {
              <tr>
                <td class="code">{{ t.technicianCode }}</td>
                <td><strong>{{ t.fullName }}</strong></td>
                <td>{{ t.skillArea }}</td><td>{{ t.phone }}</td>
                <td><app-status-badge [status]="t.availabilityStatus" /></td>
                <td class="row-actions">
                  <button class="btn-icon" (click)="startEdit(t)">Edit</button>
                  <button class="btn-icon danger" (click)="askDelete(t)">Delete</button>
                </td>
              </tr>
            }
          </tbody>
        </table>
        </div>
        <p class="hint" style="margin:12px 0 0">{{ availableCount() }} available · allocation happens on a job card, not here.</p>
      </section>
    }

    @if (pendingDelete(); as t) {
      <app-confirm-dialog title="Delete technician?" [message]="'Delete ' + t.fullName + ' (' + t.technicianCode + ')? The backend refuses if they are allocated to job cards.'"
        confirmLabel="Delete technician" (confirm)="doDelete()" (cancel)="pendingDelete.set(null)" />
    }
  `,
})
export class TechniciansComponent implements OnInit {
  private api = inject(ApiService);
  private fb = inject(FormBuilder);
  rows = signal<Technician[]>([]);
  loading = signal(true); saving = signal(false);
  error = signal(''); notice = signal('');
  search = signal('');
  pendingDelete = signal<Technician | null>(null);
  editingId = signal<number | null>(null);
  showForm = signal(false);
  serverErrors = signal<Record<string, string>>({});
  statuses = AVAILABILITY_STATUSES;
  private timer?: ReturnType<typeof setTimeout>;

  form = this.fb.nonNullable.group({
    technicianCode: ['', [Validators.required, Validators.maxLength(30)]],
    fullName: ['', [Validators.required, Validators.maxLength(100)]],
    skillArea: ['', [Validators.required, Validators.maxLength(80)]],
    phone: ['', [Validators.required, Validators.pattern(/^[0-9+ -]{10,20}$/)]],
    availabilityStatus: ['', Validators.required],
  });

  ngOnInit(): void { this.load(''); }
  load(search: string): void {
    this.loading.set(true);
    this.api.technicians(search).subscribe({
      next: r => { this.rows.set(r); this.loading.set(false); },
      error: (e: ApiFailure) => { this.error.set(e.message); this.loading.set(false); },
    });
  }
  onSearch(v: string): void {
    this.search.set(v); this.error.set('');
    clearTimeout(this.timer); this.timer = setTimeout(() => this.load(v), 300);
  }
  availableCount(): number { return this.rows().filter(t => t.availabilityStatus === 'AVAILABLE').length; }
  invalid(name: string): boolean { const f = this.form.get(name); return !!f && f.invalid && (f.touched || f.dirty); }
  msg(name: string, fallback: string): string { return this.serverErrors()[name] ?? fallback; }

  startAdd(): void { this.editingId.set(null); this.showForm.set(true); this.error.set(''); this.serverErrors.set({}); this.form.reset(); }
  startEdit(t: Technician): void {
    this.editingId.set(t.technicianId); this.showForm.set(true); this.error.set(''); this.serverErrors.set({});
    this.form.setValue({ technicianCode: t.technicianCode, fullName: t.fullName, skillArea: t.skillArea, phone: t.phone, availabilityStatus: t.availabilityStatus });
  }
  cancelForm(): void { this.showForm.set(false); this.editingId.set(null); this.form.reset(); }
  askDelete(t: Technician): void { this.pendingDelete.set(t); }

  save(): void {
    this.form.markAllAsTouched(); this.serverErrors.set({});
    if (this.form.invalid) return;
    this.saving.set(true); this.error.set('');
    const g = this.form.getRawValue();
    const payload = { technicianCode: g.technicianCode, fullName: g.fullName, skillArea: g.skillArea, phone: g.phone, availabilityStatus: g.availabilityStatus as Technician['availabilityStatus'] };
    const done = (m: string) => { this.saving.set(false); this.notice.set(m); this.cancelForm(); this.load(this.search()); };
    const fail = (e: ApiFailure) => {
      this.saving.set(false); this.serverErrors.set(e.fieldErrors);
      this.error.set(e.message + (Object.keys(e.fieldErrors).length ? ' — check the highlighted fields.' : ''));
      Object.keys(e.fieldErrors).forEach(k => this.form.get(k)?.setErrors({ server: e.fieldErrors[k] }));
    };
    if (this.editingId()) this.api.updateTechnician(this.editingId()!, payload).subscribe({ next: () => done('Technician updated.'), error: fail });
    else this.api.createTechnician(payload).subscribe({ next: () => done('Technician added to the directory.'), error: fail });
  }
  doDelete(): void {
    const t = this.pendingDelete(); if (!t) return;
    this.api.deleteTechnician(t.technicianId).subscribe({
      next: () => { this.pendingDelete.set(null); this.notice.set(`Technician ${t.technicianCode} deleted.`); this.load(this.search()); },
      error: (e: ApiFailure) => { this.pendingDelete.set(null); this.error.set(e.message); },
    });
  }
}
