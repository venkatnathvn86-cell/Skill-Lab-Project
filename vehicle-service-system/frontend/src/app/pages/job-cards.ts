import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ApiService, ApiFailure } from '../services/api.service';
import { JOB_STATUSES, JobCard, JobStatus, inr } from '../models';
import { StatusBadgeComponent } from '../shared/status-badge';

@Component({
  selector: 'app-job-cards',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, StatusBadgeComponent],
  template: `
    <div class="page-head">
      <div>
        <h1>Job cards</h1>
        <p class="sub">Work opened from a booking. A job card is created from the bookings page (one per booking) — open a card here to move its status, change the technician or revise the estimate.</p>
      </div>
      <div class="toolbar">
        <div class="search-box"><input class="form-control" placeholder="Search job card №…" [value]="search()" (input)="onSearch($any($event.target).value)" aria-label="Search job cards"></div>
        <a class="btn-amber" routerLink="/bookings" style="text-decoration:none;display:inline-block">From a booking</a>
      </div>
    </div>

    @if (error()) { <div class="alert-x error"><span>⚠</span><span>{{ error() }}</span></div> }

    <div class="toolbar" style="margin-bottom:16px" role="group" aria-label="Filter by status">
      <button class="btn-icon" [style.border-color]="statusFilter() === '' ? '#1b2430' : ''" [style.background]="statusFilter() === '' ? '#e9ecef' : ''" (click)="setFilter('')">All statuses</button>
      @for (s of statuses; track s) {
        <button class="btn-icon" [style.border-color]="statusFilter() === s ? '#1b2430' : ''" [style.background]="statusFilter() === s ? '#e9ecef' : ''" (click)="setFilter(s)">{{ s.replace('_',' ') }} <span class="code">({{ count(s) }})</span></button>
      }
    </div>

    @if (loading()) { <p><span class="spin"></span>Loading job cards…</p> }
    @else if (visible().length === 0) {
      <div class="empty"><strong>No job cards here</strong>{{ statusFilter() ? 'No cards in this stage — pick another stage above.' : 'Convert a booking into the first job card.' }}</div>
    } @else {
      <section class="panel">
        <div style="overflow-x:auto">
        <table class="tbl">
          <thead><tr><th>Job card</th><th>Vehicle</th><th>Booking</th><th>Opened</th><th>Promised</th><th>Technician</th><th>Estimate</th><th>Status</th><th></th></tr></thead>
          <tbody>
            @for (j of visible(); track j.jobCardId) {
              <tr [style.background]="isOverdue(j) ? '#fff3f0' : ''">
                <td><a class="code" [routerLink]="['/job-cards', j.jobCardId]">{{ j.jobCardNumber }}</a></td>
                <td><span class="plate">{{ j.vehicleRegistrationNumber }}</span></td>
                <td class="code">{{ j.bookingNumber }}</td>
                <td>{{ j.openedDate }}</td>
                <td>{{ j.promisedDate }} @if (isOverdue(j)) { <span class="badge-x st-CANCELLED">Overdue</span> }</td>
                <td>{{ j.technicianName ?? '— unallocated —' }}</td>
                <td class="money">{{ inr(j.labourEstimate) }}</td>
                <td><app-status-badge [status]="j.jobStatus" /></td>
                <td class="row-actions"><a class="btn-icon" [routerLink]="['/job-cards', j.jobCardId]">Open card</a></td>
              </tr>
            }
          </tbody>
        </table>
        </div>
        <p class="hint" style="margin:12px 0 0">Showing {{ visible().length }} of {{ rows().length }} job cards · total estimate {{ inr(total()) }}</p>
      </section>
    }
  `,
})
export class JobCardsComponent implements OnInit {
  private api = inject(ApiService);
  private route = inject(ActivatedRoute);
  rows = signal<JobCard[]>([]);
  loading = signal(true);
  error = signal('');
  search = signal('');
  statusFilter = signal('');
  statuses = JOB_STATUSES;
  inr = inr;
  private timer?: ReturnType<typeof setTimeout>;

  ngOnInit(): void {
    const s = this.route.snapshot.queryParamMap.get('status');
    if (s && (JOB_STATUSES as string[]).includes(s)) this.statusFilter.set(s);
    this.load('');
  }
  load(search: string): void {
    this.loading.set(true);
    this.api.jobCards(search).subscribe({
      next: r => { this.rows.set(r); this.loading.set(false); },
      error: (e: ApiFailure) => { this.error.set(e.message); this.loading.set(false); },
    });
  }
  onSearch(v: string): void {
    this.search.set(v); this.error.set('');
    clearTimeout(this.timer); this.timer = setTimeout(() => this.load(v), 300);
  }
  setFilter(s: string): void { this.statusFilter.set(s); }
  count(s: JobStatus): number { return this.rows().filter(j => j.jobStatus === s).length; }
  visible(): JobCard[] {
    const f = this.statusFilter();
    return f ? this.rows().filter(j => j.jobStatus === f) : this.rows();
  }
  total(): number { return this.visible().reduce((a, j) => a + Number(j.labourEstimate), 0); }
  isOverdue(j: JobCard): boolean {
    return j.promisedDate < new Date().toISOString().slice(0, 10) && j.jobStatus !== 'COMPLETED' && j.jobStatus !== 'DELIVERED';
  }
}
