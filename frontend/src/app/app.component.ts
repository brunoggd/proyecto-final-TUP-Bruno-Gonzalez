
import { Component, inject } from '@angular/core';
import { ThemeService } from './core/services/theme.service';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrl: './app.component.css'
})
export class AppComponent {
  title = 'Torneos Tenis App';

  private readonly themeService = inject(ThemeService);

  get temaActual() {
    return this.themeService.temaActual;
  }
}
