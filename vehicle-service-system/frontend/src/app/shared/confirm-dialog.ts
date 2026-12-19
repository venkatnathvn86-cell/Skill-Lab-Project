import { Component, input, output } from '@angular/core';

/** Reusable confirmation dialog (PDF §3) — used before every delete. */
@Component({
  selector: 'app-confirm-dialog',
  standalone: true,
  template: `
    <div class="modal-x" role="dialog" aria-modal="true" [attr.aria-label]="title()">
      <div class="modal-box">
        <h3>{{ title() }}</h3>
        <p>{{ message() }}</p>
        <div style="display:flex;gap:10px;justify-content:flex-end;flex-wrap:wrap">
          <button type="button" class="btn-ghost" (click)="cancel.emit()">Keep it</button>
          <button type="button" class="btn-danger-x" (click)="confirm.emit()">{{ confirmLabel() }}</button>
        </div>
      </div>
    </div>`,
})
export class ConfirmDialogComponent {
  title = input.required<string>();
  message = input.required<string>();
  confirmLabel = input('Delete');
  confirm = output<void>();
  cancel = output<void>();
}
