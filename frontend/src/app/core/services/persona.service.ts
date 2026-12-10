import { HttpClient, HttpHeaders } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { PerfilPersona, Persona } from '../interfaces/persona.interface';

@Injectable({
  providedIn: 'root'
})
export class PersonaService {
  private apiUrl = 'http://localhost:3000/api/personas';
  private http = inject(HttpClient);

  private getHeaders(): HttpHeaders {
    const token: string | null = sessionStorage.getItem('token') || '';
    const headers = new HttpHeaders({
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    });
    // console.log(headers.get('Authorization'));
    return headers;
  }

  getAll(): Observable<Persona[]> {
    return this.http.get<Persona[]>(this.apiUrl, { headers: this.getHeaders() });
  }

  getById(id: number): Observable<Persona> {
    return this.http.get<Persona>(`${this.apiUrl}/${id}`, { headers: this.getHeaders() });
  }

  getMiPerfil(): Observable<PerfilPersona> {
    return this.http.get<PerfilPersona>(`${this.apiUrl}/perfil`, { headers: this.getHeaders() });
  }

  updateMiPerfil(perfil: Pick<PerfilPersona, 'nombre' | 'apellido' | 'fecha_nacimiento'>): Observable<PerfilPersona> {
    return this.http.put<PerfilPersona>(`${this.apiUrl}/perfil`, perfil, { headers: this.getHeaders() });
  }

  create(persona: Omit<Persona, 'id_persona'>): Observable<Persona> {
    return this.http.post<Persona>(this.apiUrl, persona, { headers: this.getHeaders() });
  }

  update(id: number, persona: Omit<Persona, 'id_persona'>): Observable<Persona> {
    return this.http.put<Persona>(`${this.apiUrl}/${id}`, persona, { headers: this.getHeaders() });
  }

  remove(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`, { headers: this.getHeaders() });
  }

  uploadFotoPerfil(foto: File): Observable<{ mensaje: string; foto_perfil: string }> {
    const formData = new FormData();
    formData.append('foto', foto);

    return this.http.put<{ mensaje: string; foto_perfil: string }>(
      `${this.apiUrl}/perfil/foto`,
      formData,
      {
        headers: new HttpHeaders({
          'Authorization': `Bearer ${sessionStorage.getItem('token') || ''}`
        })
      }
    );
  }

  deleteFotoPerfil(): Observable<{ mensaje: string; foto_perfil: null }> {
    return this.http.delete<{ mensaje: string; foto_perfil: null }>(`${this.apiUrl}/perfil/foto`, { headers: this.getHeaders() });
  }
}
