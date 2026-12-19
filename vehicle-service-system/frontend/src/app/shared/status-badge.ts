import { Component, input } from '@angular/core';
import { statusLabel } from '../models';

/** Reusable status indicator (PDF §3). Colour classes live in styles.css (.st-*). */
@Component({
  selector: 'app-status-badge',
  standalone: true,
  template: `<span class="badge-x st-{{ status() }}">{{ displayLabel() }}</span>`,
})
export class StatusBadgeComponent {
  status = input.required<string>();
  label = input<string>('');
  displayLabel(): string { return this.label() || statusLabel(this.status()); }
}
