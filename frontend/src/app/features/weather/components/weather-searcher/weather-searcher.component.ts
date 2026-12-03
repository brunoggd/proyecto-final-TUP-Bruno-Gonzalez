import { Component, ElementRef, inject, signal, ViewChild } from '@angular/core';
import { WeatherService } from '../../../../core/services/weather.service';
import { WeatherInfo } from '../../../../core/interfaces/weather-info.interface';
import { Router } from '@angular/router';

@Component({
  selector: 'app-weather-searcher',
  templateUrl: './weather-searcher.component.html',
  styleUrl: './weather-searcher.component.css'
})
export class WeatherSearcherComponent {
  private weatherService = inject(WeatherService);
  private router = inject(Router);

  readonly loading = signal(false);
  readonly weather = signal<WeatherInfo | null>(null);
  readonly error = signal<string | null>(null);

  loadWeatherResults(city: string, country: string): void {
    if (this.loading()) return;

    const cityName = city.trim();

    if (!cityName) {
      this.weather.set(null);
      this.error.set('Por favor, ingrese el nombre de una ciudad.');
      return;
    }

    this.error.set(null);
    this.weather.set(null);
    this.loading.set(true);

    this.weatherService.getWeatherInfo(cityName, country.trim()).subscribe({
      next: (data) => {
        this.weatherService.weather = data;
        this.weather.set(data);
        this.loading.set(false);
      },
      error: (e) => {
        console.log(e);
        this.error.set('No pudimos obtener el clima. Revisá el nombre de la ciudad e intentá de nuevo.');
        this.loading.set(false);
      }
    });
  }

  volver(): void {
    this.router.navigate(['/torneos']);
  }
}
