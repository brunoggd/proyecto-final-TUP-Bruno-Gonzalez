import { Component, EventEmitter, Input, Output } from '@angular/core';

@Component({
  selector: 'app-advice',
  templateUrl: './advice.component.html',
  styleUrl: './advice.component.css'
})
export class AdviceComponent {
  @Input({ required: true }) message = '';
  @Input() type: 'error' | 'success' | 'info' = 'error';
  @Input() retryLabel = 'Reintentar';
  @Input() showRetry = true;
  @Input() dismissible = false;
  @Output() retry = new EventEmitter<void>();
  @Output() dismiss = new EventEmitter<void>();
}
