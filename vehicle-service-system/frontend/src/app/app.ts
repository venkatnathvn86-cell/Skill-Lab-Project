import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <div class="shell">
      <aside class="rail">
        <div class="rail-brand">
          <div class="mark">Service<span>Bay</span></div>
          <p>Vehicle service centre job cards — booking to delivery, on one board.</p>
        </div>
        <nav class="rail-nav" aria-label="Workshop">
          <a routerLink="/dashboard" routerLinkActive="active"><span class="bay-no">B1</span> Dashboard</a>
          <a routerLink="/customers" routerLinkActive="active"><span class="bay-no">B2</span> Customers</a>
          <a routerLink="/vehicles" routerLinkActive="active"><span class="bay-no">B3</span> Vehicles</a>
          <a routerLink="/bookings" routerLinkActive="active"><span class="bay-no">B4</span> Service bookings</a>
          <a routerLink="/technicians" routerLinkActive="active"><span class="bay-no">B5</span> Technicians</a>
          <a routerLink="/job-cards" routerLinkActive="active"><span class="bay-no">B6</span> Job cards</a>
        </nav>
        <div class="rail-foot">
          <strong>How work flows</strong>
          Customer → Vehicle → Booking → Job card → Delivered.<br>
          Booking to job card is one click on the bookings page.
        </div>
      </aside>

      <div class="main">
        <div class="process-strip">
          <span class="label">Service lane</span>
          <nav class="process-steps" aria-label="Workflow">
            <a class="step" routerLink="/customers"><span class="dot">1</span> Customer</a><span class="arrow">→</span>
            <a class="step" routerLink="/vehicles"><span class="dot">2</span> Vehicle</a><span class="arrow">→</span>
            <a class="step" routerLink="/bookings"><span class="dot">3</span> Booking</a><span class="arrow">→</span>
            <a class="step" routerLink="/job-cards"><span class="dot">4</span> Job card</a><span class="arrow">→</span>
            <a class="step" routerLink="/dashboard"><span class="dot">5</span> Delivered</a>
          </nav>
          <span class="today">{{ today }}</span>
        </div>
        <div class="content">
          <router-outlet />
        </div>
      </div>
    </div>`,
})
export class App {
  today = new Date().toLocaleDateString('en-IN', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' }).toUpperCase();
}
