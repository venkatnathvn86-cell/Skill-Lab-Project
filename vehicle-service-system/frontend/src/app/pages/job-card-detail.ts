import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { ApiService, ApiFailure } from '../services/api.service';
import { JOB_STATUSES, JobCard, JobStatus, NEXT_JOB_STATUS, Technician, inr, statusLabel } from '../models';
import { StatusBadgeComponent } from '../shared/status-badge';
import { ConfirmDialogComponent } from '../shared/confirm-dialog';

@Component({
  selector: 'app-job-card-detail',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, StatusBadgeComponent, ConfirmDialogComponent],
  template: `
    <p style="margin:0 0 10px"><a routerLink="/job-cards">← All job cards</a></p>

    @if (error()) { <div class="alert-x error"><span>⚠</span><span>{{ error() }}</span></div> }
    @if (notice()) { <div class="alert-x ok"><span>✓</span><span>{{ notice() }}</span></div> }
    @if (loading()) { <p><span class="spin"></span>Opening job card…</p> }

    @if (card(); as j) {
      <div class="page-head">
        <div>
          <h1>{{ j.jobCardNumber }} <span class="plate" style="font-size:16px;vertical-align:middle">{{ j.vehicleRegistrationNumber }}</span></h1>
          <p class="sub">From booking <span class="code">{{ j.bookingNumber }}</span> · promised <strong>{{ j.promisedDate }}</strong>
            @if (isOverdue()) { <span class="badge-x st-CANCELLED">Past promised date</span> }</p>
        </div>
        <div class="toolbar">
          <app-status-badge [status]="j.jobStatus" />
          @if (j.jobStatus !== 'COMPLETED' && j.jobStatus !== 'DELIVERED') {
            <button class="btn-icon danger" (click)="askDelete()">Delete card</button>
          } @else {
            <span class="help">Completed/delivered cards cannot be deleted.</span>
          }
        </div>
      </div>

      <!-- status flow: only moves the backend permits are offered -->
      <section class="panel" aria-label="Job status">
        <h2>Where the job stands</h2>
        <p class="hint">Open → In progress → Completed → Delivered, with In progress ↔ On hold. The backend rejects any other jump.</p>
        <div class="flow" aria-label="Status flow">
          @for (s of flow; track s; let i = $index) {
            @if (i > 0) { <span class="flow-link"></span> }
            <span class="flow-step">
              <span class="flow-node" [class.done]="isDone(s, j.jobStatus)" [class.current]="s === j.jobStatus" [class.held]="s === 'ON_HOLD' && j.jobStatus === 'ON_HOLD'">{{ statusLabel(s) }}</span>
            </span>
          }
        </div>
        @if (nextStatuses(j.jobStatus).length) {
          <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:16px;align-items:center">
            <span style="font-weight:600">Move to:</span>
            @for (s of nextStatuses(j.jobStatus); track s) {
              <button class="btn-amber" (click)="moveTo(s)" [disabled]="saving()">{{ saving() ? 'Saving…' : statusLabel(s) }}</button>
            }
          </div>
        } @else {
          <p class="help" style="margin-top:12px">This job is delivered — no further status moves.</p>
        }
      </section>

      <div class="detail-grid">
        <section class="panel">
          <h2>Job card details</h2>
          <p class="hint">Edit the estimate, allocation or notes, then save. Status changes go through the buttons above so illegal jumps are never sent.</p>
          <form [formGroup]="form" (ngSubmit)="save()" novalidate>
            <div class="form-grid">
              <div><label class="flabel" for="dnum">Job card number <span class="req">*</span></label>
                <input id="dnum" class="form-control" formControlName="jobCardNumber" maxlength="30">
                @if (invalid('jobCardNumber')) { <div class="err">{{ msg('jobCardNumber', 'Job card number is required and unique.') }}</div> }</div>
              <div><label class="flabel" for="dtech">Technician</label>
                <select id="dtech" class="form-select" formControlName="technicianId">
                  <option value="">— Unallocated —</option>
                  @for (t of technicians(); track t.technicianId) {
                    <option [value]="t.technicianId" [disabled]="t.availabilityStatus === 'ON_LEAVE'">{{ t.fullName }} — {{ t.skillArea }} ({{ t.availabilityStatus.replace('_',' ') }})</option>
                  }
                </select>
                <div class="help">On-leave technicians cannot be allocated.</div></div>
              <div><label class="flabel" for="dopen">Opened date <span class="req">*</span></label>
                <input id="dopen" type="date" class="form-control" formControlName="openedDate"></div>
              <div><label class="flabel" for="dprom">Promised date <span class="req">*</span></label>
                <input id="dprom" type="date" class="form-control" formControlName="promisedDate">
                @if (dateBad()) { <div class="err">Promised date cannot be before the opened date.</div> }</div>
              <div><label class="flabel" for="dest">Labour estimate (₹) <span class="req">*</span></label>
                <input id="dest" type="number" min="0" step="0.01" class="form-control" formControlName="labourEstimate">
                @if (invalid('labourEstimate')) { <div class="err">{{ msg('labourEstimate', 'Estimate must be 0 or more — negative estimates are rejected.') }}</div> }</div>
              <div><label class="flabel">Current estimate</label>
                <div class="money" style="font-size:22px;padding-top:6px">{{ inr(j.labourEstimate) }}</div></div>
              <div class="full"><label class="flabel" for="dnote">Service / completion notes</label>
                <textarea id="dnote" class="form-control" rows="3" formControlName="completionNotes" maxlength="1000" placeholder="Work done, parts fitted (notes only — no inventory in this system), road-test result…"></textarea>
                @if (invalid('completionNotes')) { <div class="err">Notes are too long (max 1000 characters).</div> }</div>
            </div>
            <div style="display:flex;gap:10px;margin-top:18px;flex-wrap:wrap">
              <button class="btn-primary-x" type="submit" [disabled]="saving() || form.invalid || dateBad()">{{ saving() ? 'Saving…' : 'Save card changes' }}</button>
            </div>
          </form>
        </section>

        <section class="panel amber-top">
          <h2>On the card</h2>
          <dl class="kv">
            <dt>Vehicle</dt><dd><span class="plate">{{ j.vehicleRegistrationNumber }}</span></dd>
            <dt>Booking</dt><dd class="code">{{ j.bookingNumber }}</dd>
            <dt>Technician</dt><dd>{{ j.technicianName ?? 'Not allocated yet' }}</dd>
            <dt>Opened</dt><dd>{{ j.openedDate }}</dd>
            <dt>Promised</dt><dd>{{ j.promisedDate }} @if (isOverdue()) { <span style="color:var(--red)">(overdue)</span> }</dd>
            <dt>Status</dt><dd><app-status-badge [status]="j.jobStatus" /></dd>
            <dt>Estimate</dt><dd class="money">{{ inr(j.labourEstimate) }}</dd>
          </dl>
          @if (j.completionNotes) {
            <h3 style="font-size:16px;margin:18px 0 4px;text-transform:uppercase">Service notes</h3>
            <p style="margin:0;white-space:pre-wrap">{{ j.completionNotes }}</p>
          }
          <p class="help" style="margin-top:16px">Estimate changes are labour only. Payment collection is outside this system's scope.</p>
        </section>
      </div>
    }

    @if (pendingDelete()) {
      <app-confirm-dialog title="Delete this job card?" message="Delete this job card? The booking stays converted. Completed and delivered cards cannot be deleted."
        confirmLabel="Delete job card" (confirm)="doDelete()" (cancel)="pendingDelete.set(false)" />
    }
  `,
})
export class JobCardDetailComponent implements OnInit {
  private api = inject(ApiService);
  private fb = inject(FormBuilder);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  card = signal<JobCard | null>(null);
  technicians = signal<Technician[]>([]);
  loading = signal(true); saving = signal(false);
  error = signal(''); notice = signal('');
  pendingDelete = signal(false);
  serverErrors = signal<Record<string, string>>({});
  flow: JobStatus[] = ['OPEN', 'IN_PROGRESS', 'ON_HOLD', 'COMPLETED', 'DELIVERED'];
  inr = inr; statusLabel = statusLabel;
  private id = 0;

  form = this.fb.nonNullable.group({
    jobCardNumber: ['', [Validators.required, Validators.maxLength(30)]],
    technicianId: [''],
    openedDate: ['', Validators.required],
    promisedDate: ['', Validators.required],
    labourEstimate: ['', [Validators.required, Validators.min(0)]],
    completionNotes: ['', [Validators.maxLength(1000)]],
  });

  ngOnInit(): void {
    this.id = Number(this.route.snapshot.paramMap.get('id'));
    forkJoin({ card: this.api.jobCard(this.id), techs: this.api.technicians() }).subscribe({
      next: r => { this.technicians.set(r.techs); this.applyCard(r.card); this.loading.set(false); },
      error: (e: ApiFailure) => { this.error.set(e.message); this.loading.set(false); },
    });
  }

  private applyCard(j: JobCard): void {
    this.card.set(j);
    this.form.setValue({
      jobCardNumber: j.jobCardNumber, technicianId: j.technicianId ? String(j.technicianId) : '',
      openedDate: j.openedDate, promisedDate: j.promisedDate,
      labourEstimate: String(j.labourEstimate), completionNotes: j.completionNotes ?? '',
    });
    this.form.markAsPristine();
  }

  invalid(name: string): boolean { const f = this.form.get(name); return !!f && f.invalid && (f.touched || f.dirty); }
  msg(name: string, fallback: string): string { return this.serverErrors()[name] ?? fallback; }
  dateBad(): boolean {
    const a = this.form.value.openedDate, b = this.form.value.promisedDate;
    return !!a && !!b && b < a;
  }
  isOverdue(): boolean {
    const j = this.card(); if (!j) return false;
    return j.promisedDate < new Date().toISOString().slice(0, 10) && j.jobStatus !== 'COMPLETED' && j.jobStatus !== 'DELIVERED';
  }
  nextStatuses(s: JobStatus): JobStatus[] { return NEXT_JOB_STATUS[s] ?? []; }
  isDone(s: JobStatus, current: JobStatus): boolean {
    const order: JobStatus[] = ['OPEN', 'IN_PROGRESS', 'COMPLETED', 'DELIVERED'];
    if (s === 'ON_HOLD') return false;
    const cur = current === 'ON_HOLD' ? 'IN_PROGRESS' : current;
    return order.indexOf(s) < order.indexOf(cur);
  }

  private payload(status: JobStatus) {
    const g = this.form.getRawValue();
    return {
      jobCardNumber: g.jobCardNumber, bookingId: this.card()!.bookingId,
      technicianId: g.technicianId ? Number(g.technicianId) : null,
      openedDate: g.openedDate, promisedDate: g.promisedDate,
      labourEstimate: Number(g.labourEstimate), jobStatus: status, completionNotes: g.completionNotes,
    };
  }

  moveTo(s: JobStatus): void {
    const j = this.card(); if (!j || this.saving()) return;
    this.saving.set(true); this.error.set(''); this.serverErrors.set({});
    // Send the card as currently shown so a status move never invents edits.
    this.api.updateJobCard(j.jobCardId, this.payload(s)).subscribe({
      next: updated => { this.saving.set(false); this.applyCard(updated); this.notice.set(`Job card is now ${statusLabel(s)}.`); },
      error: (e: ApiFailure) => { this.saving.set(false); this.error.set(e.message); },
    });
  }

  save(): void {
    const j = this.card(); if (!j) return;
    this.form.markAllAsTouched(); this.serverErrors.set({});
    if (this.form.invalid || this.dateBad()) return;
    this.saving.set(true); this.error.set('');
    this.api.updateJobCard(j.jobCardId, this.payload(j.jobStatus)).subscribe({
      next: updated => { this.saving.set(false); this.applyCard(updated); this.notice.set('Job card saved — estimate, allocation and notes updated.'); },
      error: (e: ApiFailure) => {
        this.saving.set(false); this.serverErrors.set(e.fieldErrors);
        this.error.set(e.message + (Object.keys(e.fieldErrors).length ? ' — check the highlighted fields.' : ''));
        Object.keys(e.fieldErrors).forEach(k => this.form.get(k)?.setErrors({ server: e.fieldErrors[k] }));
      },
    });
  }

  askDelete(): void { this.pendingDelete.set(true); }
  doDelete(): void {
    const j = this.card(); if (!j) return;
    this.api.deleteJobCard(j.jobCardId).subscribe({
      next: () => this.router.navigate(['/job-cards']),
      error: (e: ApiFailure) => { this.pendingDelete.set(false); this.error.set(e.message); },
    });
  }
}
