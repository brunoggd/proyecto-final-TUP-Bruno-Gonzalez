import { Injectable } from '@angular/core';

export interface UsuarioPayload {
  id: number;
  nombre: string;
  rol: 'organizador' | 'jugador' | 'espectador';
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  get token(): string | null {
    return sessionStorage.getItem('token');
  }

  get payload(): UsuarioPayload | null {
    const token = this.token;

    if (!token) { return null; }

    try {
      return JSON.parse(atob(token.split('.')[1]));

    } catch {
      return null;
    }
  }

  get usuarioId(): number | null {
    return this.payload?.id ?? null;
  }

  get nombre(): string | null {
    const id = this.usuarioId;
    const nombreActualizado = id === null ? null : sessionStorage.getItem(`nombrePerfil_${id}`);
    return nombreActualizado ?? this.payload?.nombre ?? null;
  }

  get rol(): string | null {
    return this.payload?.rol ?? null;
  }

  get autenticado(): boolean {
    return !!this.token;
    // El doble !! lo convierte a booleano
  }

  esOrganizador(): boolean {
    return this.rol === 'organizador';
  }

  esJugador(): boolean {
    return this.rol === 'jugador';
  }

  esEspectador(): boolean {
    return this.rol === 'espectador';
  }

  actualizarNombre(nombre: string): void {
    const id = this.usuarioId;
    if (id !== null) sessionStorage.setItem(`nombrePerfil_${id}`, nombre);
  }

  logout(): void {
    const id = this.usuarioId;
    sessionStorage.removeItem('token');
    if (id !== null) sessionStorage.removeItem(`nombrePerfil_${id}`);
  }
}
