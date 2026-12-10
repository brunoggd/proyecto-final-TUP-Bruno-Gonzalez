
import { Injectable } from '@angular/core';

export type Tema = 'claro' | 'oscuro';

@Injectable({
  providedIn: 'root'
})
export class ThemeService {
  private readonly storageKey = 'tema-aplicacion';

  temaActual: Tema = 'claro';

  constructor() {
    this.cargarTema();
  }

  alternarTema(): void {
    this.establecerTema(this.temaActual === 'claro' ? 'oscuro' : 'claro');
  }

  establecerTema(tema: Tema): void {
    this.temaActual = tema;

    document.documentElement.setAttribute('data-theme', tema);

    try {
      localStorage.setItem(this.storageKey, tema);
    } catch {
      // La aplicación sigue funcionando aunque no se pueda guardar la preferencia.
    }
  }

  private cargarTema(): void {
    try {
      const temaGuardado = localStorage.getItem(this.storageKey);

      if (temaGuardado === 'claro' || temaGuardado === 'oscuro') {
        this.temaActual = temaGuardado;
      }
    } catch {
      this.temaActual = 'claro';
    }

    document.documentElement.setAttribute('data-theme', this.temaActual);
  }
}
