import { Routes } from '@angular/router';
import { DashboardComponent } from './pages/dashboard';
import { CustomersComponent } from './pages/customers';
import { VehiclesComponent } from './pages/vehicles';
import { BookingsComponent } from './pages/bookings';
import { TechniciansComponent } from './pages/technicians';
import { JobCardsComponent } from './pages/job-cards';
import { JobCardDetailComponent } from './pages/job-card-detail';

export const routes: Routes = [
  { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
  { path: 'dashboard', component: DashboardComponent },
  { path: 'customers', component: CustomersComponent },
  { path: 'vehicles', component: VehiclesComponent },
  { path: 'bookings', component: BookingsComponent },
  { path: 'technicians', component: TechniciansComponent },
  { path: 'job-cards', component: JobCardsComponent },
  { path: 'job-cards/:id', component: JobCardDetailComponent },
  { path: '**', redirectTo: 'dashboard' },
];
