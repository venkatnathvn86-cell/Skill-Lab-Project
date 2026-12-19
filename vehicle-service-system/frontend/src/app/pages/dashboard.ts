import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ApiService, ApiFailure } from '../services/api.service';
import { DashboardSummary, JOB_STATUSES, inr } from '../models';
import { StatusBadgeComponent } from '../shared/status-badge';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink, StatusBadgeComponent],
  template: `
    <div class="page-head">
      <div>
        <h1>Workshop dashboard</h1>
        <p class="sub">Jobs by status across the lane, work that has passed its promised date, and what's due in next.</p>
      </div>
      <div class="toolbar">
        <button class="btn-ghost" (click)="load()" [disabled]="loading()">↻ Refresh board</button>
        <a class="btn-amber" routerLink="/bookings" style="text-decoration:none;display:inline-block">New booking</a>
      </div>
    </div>

    @if (error()) { <div class="alert-x error"><span>⚠</span><span>{{ error() }}</span></div> }
    @if (loading()) { <p><span class="spin"></span>Loading the board from the backend…</p> }

    @if (data(); as d) {
      <!-- counts -->
      <div class="count-strip" aria-label="Totals">
        <a class="count-cell" routerLink="/customers"><div class="n">{{ d.totalCustomers }}</div><div class="l">Customers on file</div></a>
        <a class="count-cell" routerLink="/vehicles"><div class="n">{{ d.totalVehicles }}</div><div class="l">Vehicles registered</div></a>
        <a class="count-cell" routerLink="/technicians"><div class="n">{{ d.availableTechnicians }}</div><div class="l">Technicians available now (of {{ d.totalTechnicians }})</div></a>
        <div class="count-cell"><div class="n">{{ inr(d.totalLabourEstimate).replace('.00','') }}</div><div class="l">Total labour estimate, all job cards</div></div>
      </div>

      <!-- the lane: jobs by status, left to right is the real flow -->
      <section class="panel" aria-label="Jobs by status">
        <h2>Jobs in the lane</h2>
        <p class="hint">Open → In progress → Completed → Delivered. On hold sits beside in-progress — select a stage to see those job cards.</p>
        <div class="lane">
          @for (s of stages; track s) {
            <a class="lane-stage" [class.hot]="(d.jobsByStatus[s] ?? 0) > 0 && s === 'ON_HOLD'" [class.done]="s === 'DELIVERED'"
               [routerLink]="['/job-cards']" [queryParams]="{ status: s }">
              <div class="stage-name">{{ label(s) }}</div>
              <div class="stage-count">{{ d.jobsByStatus[s] ?? 0 }}</div>
              <div class="stage-bar"><div class="stage-fill" [style.width.%]="pct(d.jobsByStatus[s] ?? 0, maxJobs(d))"></div></div>
            </a>
          }
        </div>
        <p class="hint" style="margin:0">Bookings: {{ bookingSummary(d) }} · Job cards total: <strong>{{ d.totalJobCards }}</strong></p>
      </section>

      <div class="detail-grid">
        <section class="panel red-top" aria-label="Delayed jobs">
          <h2>Past promised date</h2>
          <p class="hint">Promised date has passed and the job is not completed or delivered. Chase these first.</p>
          @if (d.delayedJobs.length === 0) {
            <div class="empty"><strong>Nothing overdue</strong>No job card has passed its promised date.</div>
          } @else {
            @for (j of d.delayedJobs; track j.jobCardId) {
              <div class="slip overdue">
                <div>
                  <div class="what"><a [routerLink]="['/job-cards', j.jobCardId]">{{ j.jobCardNumber }}</a> · <span class="plate">{{ j.vehicleRegistrationNumber }}</span></div>
                  <div class="meta">Promised {{ j.promisedDate }} · {{ j.technicianName ?? 'No technician allocated' }} · {{ inr(j.labourEstimate) }}</div>
                </div>
                <app-status-badge [status]="j.jobStatus" />
              </div>
            }
          }
        </section>

        <section class="panel amber-top" aria-label="Upcoming bookings">
          <h2>Coming in next</h2>
          <p class="hint">Earliest preferred dates first.</p>
          @if (d.upcomingBookings.length === 0) {
            <div class="empty"><strong>No bookings</strong>Create a booking and it will appear here.</div>
          } @else {
            @for (b of d.upcomingBookings; track b.bookingId) {
              <div class="slip">
                <div>
                  <div class="what">{{ b.bookingNumber }} · <span class="plate">{{ b.vehicleRegistrationNumber }}</span></div>
                  <div class="meta">{{ b.customerName }} · preferred {{ b.preferredDate }}<br>{{ b.complaint }}</div>
                </div>
                <app-status-badge [status]="b.bookingStatus" />
              </div>
            }
          }
        </section>
      </div>

      <section class="panel" aria-label="Recent job cards">
        <h2>Most recent job cards</h2>
        <p class="hint">Latest opened first — select one to update its status or estimate.</p>
        @if (d.recentJobs.length === 0) {
          <div class="empty"><strong>No job cards yet</strong>Convert a booking on the bookings page to open the first job card.</div>
        } @else {
          <div style="overflow-x:auto">
          <table class="tbl">
            <thead><tr><th>Job card</th><th>Vehicle</th><th>Booking</th><th>Promised</th><th>Technician</th><th>Estimate</th><th>Status</th><th></th></tr></thead>
            <tbody>
              @for (j of d.recentJobs; track j.jobCardId) {
                <tr>
                  <td class="code">{{ j.jobCardNumber }}</td>
                  <td><span class="plate">{{ j.vehicleRegistrationNumber }}</span></td>
                  <td class="code">{{ j.bookingNumber }}</td>
                  <td>{{ j.promisedDate }}</td>
                  <td>{{ j.technicianName ?? '— unallocated —' }}</td>
                  <td class="money">{{ inr(j.labourEstimate) }}</td>
                  <td><app-status-badge [status]="j.jobStatus" /></td>
                  <td class="row-actions"><a class="btn-icon" [routerLink]="['/job-cards', j.jobCardId]">Open</a></td>
                </tr>
              }
            </tbody>
          </table>
          </div>
        }
      </section>
    }
  `,
})
export class DashboardComponent implements OnInit {
  private api = inject(ApiService);
  data = signal<DashboardSummary | null>(null);
  loading = signal(true);
  error = signal('');
  stages = JOB_STATUSES;
  inr = inr;

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading.set(true); this.error.set('');
    this.api.dashboard().subscribe({
      next: d => { this.data.set(d); this.loading.set(false); },
      error: (e: ApiFailure) => { this.error.set(e.message); this.loading.set(false); },
    });
  }
  label(s: string): string { return s.replace(/_/g, ' '); }
  maxJobs(d: DashboardSummary): number { return Math.max(1, ...this.stages.map(s => d.jobsByStatus[s] ?? 0)); }
  pct(n: number, max: number): number { return max ? Math.round((n / max) * 100) : 0; }
  bookingSummary(d: DashboardSummary): string {
    return Object.entries(d.bookingsByStatus).map(([k, v]) => `${this.label(k)} ${v}`).join(' · ');
  }
}
