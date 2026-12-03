import { Component, inject, Input, OnChanges, OnInit, SimpleChanges } from '@angular/core';
import { InscripcionConTorneo } from '../../../../core/interfaces/inscripcion-con-torneo.interface';
import { InscripcionService } from '../../../../core/services/inscripcion.service';

@Component({
  selector: 'app-mis-inscripciones',
  templateUrl: './mis-inscripciones.component.html',
  styleUrl: './mis-inscripciones.component.css'
})
export class MisInscripcionesComponent implements OnInit, OnChanges {
  @Input() refreshToken = 0;

  private inscripcionService = inject(InscripcionService);

  readonly pageSize = 5;
  inscripciones: InscripcionConTorneo[] = [];
  total = 0;
  currentPage = 1;
  loading = false;
  cancelandoId: number | null = null;
  errorCarga: string | null = null;
  errorAccion: string | null = null;
  mensajeExito: string | null = null;

  get totalPages(): number {
    return Math.ceil(this.total / this.pageSize);
  }

  ngOnInit(): void {
    this.cargar();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['refreshToken'] && !changes['refreshToken'].firstChange) {
      this.cargar(1);
    }
  }

  cargar(page = this.currentPage): void {
    this.loading = true;
    this.errorCarga = null;

    const offset = (page - 1) * this.pageSize;

    this.inscripcionService.getMine(this.pageSize, offset).subscribe({
      next: (resultado) => {
        this.inscripciones = resultado.data;
        this.total = resultado.total;
        this.currentPage = page;
        this.loading = false;
      },
      error: (error) => {
        console.error(error);
        this.errorCarga = error.error?.error ?? 'No pudimos cargar tus inscripciones. Intentá de nuevo.';
        this.loading = false;
      }
    });
  }

  cancelar(inscripcion: InscripcionConTorneo): void {
    if (this.cancelandoId !== null) return;

    this.errorAccion = null;
    this.mensajeExito = null;
    this.cancelandoId = inscripcion.id_inscripcion;

    this.inscripcionService.remove(inscripcion.id_inscripcion).subscribe({
      next: () => {
        const pagina = this.inscripciones.length === 1 && this.currentPage > 1
          ? this.currentPage - 1
          : this.currentPage;

        this.cancelandoId = null;
        this.mensajeExito = `Cancelaste tu inscripción en ${inscripcion.nombre}.`;
        this.cargar(pagina);
      },
      error: (error) => {
        console.error(error);
        this.errorAccion = error.error?.error ?? 'No pudimos cancelar la inscripción. Intentá de nuevo.';
        this.cancelandoId = null;
      }
    });
  }

  cambiarPagina(page: number): void {
    if (page < 1 || page > this.totalPages || page === this.currentPage) return;
    this.cargar(page);
  }

  limpiarAviso(): void {
    this.mensajeExito = null;
    this.errorAccion = null;
  }

  etiquetaEstado(estado: InscripcionConTorneo['estado']): string {
    switch (estado) {
      case 'inscripcion_abierta': return 'Inscripciones abiertas';
      case 'en_curso': return 'En curso';
      case 'finalizado': return 'Finalizado';
    }

    return 'Estado no disponible';
  }

  ocupacion(inscripcion: InscripcionConTorneo): number {
    if (inscripcion.jugadores <= 0) return 0;
    return Math.min(100, Math.round(inscripcion.inscriptosActuales / inscripcion.jugadores * 100));
  }
}
