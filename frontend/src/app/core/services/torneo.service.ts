import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { Torneo } from '../interfaces/torneo.interface';
import { JugadorInscripto } from '../interfaces/jugador-inscripto';
import { PartidoDTO } from '../interfaces/partido-dto.interface';
import { SedeTorneo } from '../interfaces/sede-torneo.interface';
import { TorneoAlta, TorneoEdicion } from '../interfaces/torneo-alta.interface';
import { PaginatedResult } from '../interfaces/paginated-result.interface';

@Injectable({
  providedIn: 'root'
})
export class TorneoService {
  private apiUrl: string = 'http://localhost:3000/api/torneos';
  private http = inject(HttpClient);

  private getHeaders(): HttpHeaders {
    const token: string | null = sessionStorage.getItem('token') || '';
    const headers = new HttpHeaders ({
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    });
    // console.log(headers.get('Authorization'));
    return headers;
  }

  private getAuthHeaders(): HttpHeaders {
    const token: string | null = sessionStorage.getItem('token') || '';

    return new HttpHeaders({'Authorization': `Bearer ${token}`});
  }

  getAll(limit: number, offset: number): Observable<PaginatedResult<Torneo>> {
    const params = new HttpParams().set('limit', limit).set('offset', offset);

    return this.http.get<PaginatedResult<Torneo>>(this.apiUrl, {params,headers: this.getHeaders()});
  }

  getById(id: number): Observable<Torneo> {
    return this.http.get<Torneo>(`${this.apiUrl}/${id}`, { headers: this.getHeaders() });
  }

  filtrar(nombre?: string, categoria?: string, sede?: string, limit: number = 10, offset: number = 0, estado?: Torneo['estado'] | ''): Observable<PaginatedResult<Torneo>> {
    let params = new HttpParams().set('limit', limit).set('offset', offset);

    if (nombre?.trim()) {
      params = params.set('nombre', nombre.trim());
    }

    if (categoria?.trim()) {
      params = params.set('categoria', categoria.trim());
    }

    if (sede?.trim()) {
      params = params.set('sede', sede.trim());
    }

    if (estado) {
      params = params.set('estado', estado);
    }

    return this.http.get<PaginatedResult<Torneo>>(`${this.apiUrl}/filtrar`,{ params, headers: this.getHeaders() });
  }

  filtrarMisTorneos(nombre?: string, categoria?: string, sede?: string, limit = 10, offset = 0, estado?: Torneo['estado'] | ''): Observable<PaginatedResult<Torneo>> {
    let params = new HttpParams().set('limit', limit).set('offset', offset);

    if (nombre?.trim()) {
      params = params.set('nombre', nombre.trim());
    }

    if (categoria?.trim()) {
      params = params.set('categoria', categoria.trim());
    }
    
    if (sede?.trim()) {
      params = params.set('sede', sede.trim());
    }

    if (estado) {
      params = params.set('estado', estado);
    }

    return this.http.get<PaginatedResult<Torneo>>(`${this.apiUrl}/mis-torneos/filtrar`, { params, headers: this.getHeaders() });
  }

  getSedes(): Observable<SedeTorneo[]> {
    return this.http.get<SedeTorneo[]>(`${this.apiUrl}/sedes`, { headers: this.getHeaders() });
  }

  create(torneo: TorneoAlta, foto?: File | null): Observable<Torneo> {
    const formData = new FormData();

    Object.entries(torneo).forEach(([key, value]) => {
      formData.append(key, String(value));
    });

    if (foto) {
      formData.append('foto', foto);
    }

    return this.http.post<Torneo>(this.apiUrl, formData, { headers: this.getAuthHeaders() });
  }

  iniciarSorteo(idTorneo: number): Observable<{ mensaje: string; partidos: number }> {
    return this.http.post<{ mensaje: string; partidos: number }>(`${this.apiUrl}/sorteo/${idTorneo}`, {}, { headers: this.getHeaders() });
  }

  update(id: number, torneo: TorneoEdicion): Observable<Torneo> {
    return this.http.put<Torneo>(`${this.apiUrl}/${id}`, torneo, { headers: this.getHeaders() });
  }

  updateFoto(id: number, foto: File): Observable<{ mensaje: string; foto_torneo: string }> {
    const formData = new FormData();
    formData.append('foto', foto);

    return this.http.put<{ mensaje: string; foto_torneo: string }>(`${this.apiUrl}/${id}/foto`, formData, { headers: this.getAuthHeaders() });
  }

  removeFoto(id: number): Observable<{ mensaje: string; foto_torneo: null }> {
    return this.http.delete<{ mensaje: string; foto_torneo: null }>(`${this.apiUrl}/${id}/foto`, { headers: this.getHeaders() });
  }

  remove(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`, { headers: this.getHeaders() });
  }

  getPlayers(id: number): Observable<JugadorInscripto[]> {
    return this.http.get<JugadorInscripto[]>(`${this.apiUrl}/jugadores/${id}`, { headers: this.getHeaders() });
  }

  getMatches(idTorneo: number) {
    return this.http.get<PartidoDTO[]>(`${this.apiUrl}/partidos/${idTorneo}`, { headers: this.getHeaders() });
  }

  getMine(limit: number, offset: number): Observable<PaginatedResult<Torneo>> {
    const params = new HttpParams().set('limit', limit).set('offset', offset);

    return this.http.get<PaginatedResult<Torneo>>(`${this.apiUrl}/mis-torneos`,{ params, headers: this.getHeaders() });
  }
}
