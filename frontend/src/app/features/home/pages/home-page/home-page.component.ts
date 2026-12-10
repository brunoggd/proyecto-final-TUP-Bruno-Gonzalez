import { Component, inject } from '@angular/core';
import { ThemeService } from '../../../../core/services/theme.service';

@Component({
  selector: 'app-home-page',
  templateUrl: './home-page.component.html',
  styleUrl: './home-page.component.css'
})
export class HomePageComponent {
  private readonly themeService = inject(ThemeService);

  get temaActual() {
    return this.themeService.temaActual;
  }

  cambiarTema(): void {
    this.themeService.alternarTema();
  }
}
