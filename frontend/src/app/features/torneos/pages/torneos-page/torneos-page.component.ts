import { Component, computed, HostListener, inject, OnDestroy, OnInit, signal } from '@angular/core';
import { Torneo } from '../../../../core/interfaces/torneo.interface';
import { TorneoService } from '../../../../core/services/torneo.service';
import { Categoria } from '../../../../core/interfaces/categoria.interface';
import { CategoriaService } from '../../../../core/services/categoria.service';
import { InscripcionService } from '../../../../core/services/inscripcion.service';
import { JugadorInscripto } from '../../../../core/interfaces/jugador-inscripto';
import { PartidoDTO } from '../../../../core/interfaces/partido-dto.interface';
import { SedeTorneo } from '../../../../core/interfaces/sede-torneo.interface';
import { TorneoAlta, TorneoEdicion } from '../../../../core/interfaces/torneo-alta.interface';
import { Observable } from 'rxjs';
import { AuthService } from '../../../../core/services/auth.service';
import { Router } from '@angular/router';

type TorneoFeedback = {
  type: 'error' | 'success' | 'info';
  message: string;
  retryable: boolean;
};

@Component({
  selector: 'app-torneos-page',
  templateUrl: './torneos-page.component.html',
  styleUrl: './torneos-page.component.css'
})
export class TorneosPageComponent implements OnInit, OnDestroy {
  torneos: Torneo[] = [];
  categorias: Categoria[] = [];
  sedes: SedeTorneo[] = []

  jugadoresInscriptos: JugadorInscripto[] = [];
  partidos: PartidoDTO[] = [];

  private torneosService = inject(TorneoService);
  private categoriasService = inject(CategoriaService);
  private inscripcionesService = inject(InscripcionService);

  private authService = inject(AuthService);
  private router = inject(Router);

  torneoSeleccionado!: Torneo;
  categoriaTorneoSeleccionado!: Categoria;

  nombreTorneo: string = '';
  categoriaSeleccionada: string = '';
  sedeSeleccionada: string = '';
  estadoSeleccionado: Torneo['estado'] | '' = '';

  private timeOut?: ReturnType<typeof setTimeout>;

  menu: number = 0;

  observableTorneos!: Observable<Torneo[]>;
  verSoloMisTorneos: boolean = false;

  torneoEditorHabilitado: boolean = false;

  readonly currentPage = signal(1);
  readonly total = signal(0);
  readonly pageSize = 8;

  readonly totalPages = computed(() => Math.ceil(this.total() / this.pageSize));

  private modoConsulta: 'listado' | 'filtro' = 'listado';
  private overflowAnterior: string | null = null;

  modalSoloLectura = false;

  fotoSubiendoTorneo = false;

  // --- INICIO ESTADOS DE CARGA, ERROR Y RESULTADOS ENCONTRADOS ---

  readonly loading = signal(false);
  readonly errorCarga = signal<string | null>(null);
  readonly feedback = signal<TorneoFeedback | null>(null);
  readonly errorAlta = signal<string | null>(null);
  readonly guardandoTorneo = signal(false);
  misInscripcionesRefresh = 0;
  private paginaSolicitada = 1;
  private readonly erroresAuxiliares = new Set<'sedes' | 'categorias'>();

  esMiTorneo(torneo: Torneo): boolean {
    return (torneo.id_creador === this.authService.usuarioId);
  }

  private mostrarFeedback(type: TorneoFeedback['type'], message: string, retryable = false): void {
    this.feedback.set({ type, message, retryable });
  }

  limpiarFeedback(): void {
    this.feedback.set(null);
  }

  reintentarFeedback(): void {
    if (!this.feedback()?.retryable) return;

    this.erroresAuxiliares.clear();
    this.limpiarFeedback();
    this.cargarSedes();
    this.cargarCategorias();
  }

  private actualizarErrorAuxiliares(): void {
    if (this.erroresAuxiliares.size === 0) {
      if (this.feedback()?.retryable) this.limpiarFeedback();
      return;
    }

    const mensaje = this.erroresAuxiliares.size === 2
      ? 'No pudimos cargar las categorías ni las sedes.'
      : this.erroresAuxiliares.has('categorias')
        ? 'No pudimos cargar las categorías.'
        : 'No pudimos cargar las sedes.';

    this.mostrarFeedback('error', `${mensaje} Podés volver a intentarlo.`, true);
  }

  cargarTorneos(page = 1): void {
    this.paginaSolicitada = page;
    this.errorCarga.set(null);
    this.loading.set(true);

    this.modoConsulta = 'listado';

    const offset = (page - 1) * this.pageSize;
    const resultado$ = this.verSoloMisTorneos ? this.torneosService.getMine(this.pageSize, offset) : this.torneosService.getAll(this.pageSize, offset);

    resultado$.subscribe({
      next: (response) => {
        this.torneos = response.data;
        this.total.set(response.total);
        this.currentPage.set(page);

        this.loading.set(false);

        console.log('RESPONSE:', response);
      },
      error: (e) => {
        console.error(e);

        this.errorCarga.set(e.error?.error ?? 'No pudimos cargar los torneos. Intentá de nuevo.');
        this.loading.set(false);
      }
    });
  }

  private cargarTorneosFiltrados(page: number): void {
    this.paginaSolicitada = page;
    this.errorCarga.set(null);
    this.loading.set(true);
    
    const offset = (page - 1) * this.pageSize;

    const resultado$ = this.verSoloMisTorneos ? this.torneosService.filtrarMisTorneos(
      this.nombreTorneo,
      this.categoriaSeleccionada,
      this.sedeSeleccionada,
      this.pageSize,
      offset,
      this.estadoSeleccionado
    ) : this.torneosService.filtrar(
      this.nombreTorneo,
      this.categoriaSeleccionada,
      this.sedeSeleccionada,
      this.pageSize,
      offset,
      this.estadoSeleccionado
    );

    resultado$.subscribe({
      next: (response) => {
        this.torneos = response.data;
        this.total.set(response.total);
        this.currentPage.set(page);

        this.loading.set(false);
      },
      error: (e) => {
        console.error(e); 
        
        this.errorCarga.set(e.error?.error ?? 'No pudimos cargar los torneos. Intentá de nuevo.');
        this.loading.set(false);
      }
    });
  }

  cargarSedes(): void {
    this.torneosService.getSedes().subscribe({
      next: (data) => {
        this.sedes = data;
        this.erroresAuxiliares.delete('sedes');
        this.actualizarErrorAuxiliares();
      },
      error: (e) => {
        console.error(e);
        this.erroresAuxiliares.add('sedes');
        this.actualizarErrorAuxiliares();
      }
    });
  }

  cargarCategorias(): void {
    this.categoriasService.getAll().subscribe({
      next: (data) => {
        this.categorias = data;
        this.erroresAuxiliares.delete('categorias');
        this.actualizarErrorAuxiliares();
      },
      error: (e) => {
        console.error(e);
        this.erroresAuxiliares.add('categorias');
        this.actualizarErrorAuxiliares();
      }
    });
  }

  ngOnInit(): void {
    this.cargarTorneos();
    this.cargarSedes();
    this.cargarCategorias();
  }

  obtenerTorneoPorId(id: number) {
    this.torneosService.getById(id).subscribe({
      next: (data) => {
        this.torneoSeleccionado = {
          ...data,
          fechaInicio: data.fechaInicio.split('T')[0],
          fechaFin: data.fechaFin.split('T')[0]
        };

        this.torneos = this.torneos.map(t => t.id_torneo === data.id_torneo ? { ...t, estado: data.estado } : t );
        this.obtenerCategoriaTorneoSeleccionado(data.id_categoria);
      },
      error: (e) => {
        console.error(e);
        this.mostrarFeedback('error', e.error?.error ?? 'No pudimos cargar los datos del torneo.');
      }
    });
  }

  filtrar(): void {
    clearTimeout(this.timeOut);
    this.modoConsulta = 'filtro';

    this.timeOut = setTimeout(() => {
      this.cargarTorneosFiltrados(1);
    }, 500);
  }

  obtenerJugadoresInscriptos(id: number): void {
    this.torneosService.getPlayers(id).subscribe({
      next: (data) => {
        this.jugadoresInscriptos = data;
        console.log('JUGADORES INSCRIPTOS:',this.jugadoresInscriptos);
      },
      error: (e) => {
        console.error(e);
        this.mostrarFeedback('error', e.error?.error ?? 'No pudimos cargar la lista de inscriptos.');
      }
    });
  }

  obtenerPartidosDelTorneo(id: number): void {
    this.torneosService.getMatches(id).subscribe({
      next: (data) => {
        this.partidos = data;
      },
      error: (e) => {
        console.error(e);
        this.mostrarFeedback('error', e.error?.error ?? 'No pudimos cargar los partidos de este torneo.');
      }
    });
  }

  obtenerTorneo(id: number): void {
    this.obtenerTorneoPorId(id);
    this.obtenerJugadoresInscriptos(id);
    this.obtenerPartidosDelTorneo(id);
  }

  seleccionarTorneo(torneo: Torneo): void {
    const esPropio = this.esMiTorneo(torneo);
    this.modalSoloLectura = !esPropio;

    this.torneoSeleccionado = {
      ...torneo,
      fechaInicio: torneo.fechaInicio.split('T')[0],
      fechaFin: torneo.fechaFin.split('T')[0]
    };

    this.toggleEditorTorneo(true);
    this.obtenerTorneoPorId(torneo.id_torneo);
    this.obtenerPartidosDelTorneo(torneo.id_torneo);

    if (esPropio) {
      this.obtenerJugadoresInscriptos(torneo.id_torneo);
    } else {
      this.jugadoresInscriptos = [];
    }
  }

  guardarCambios(t: Torneo): void {
    const torneoMod: TorneoEdicion = {
      id_categoria: t.id_categoria,
      nombre: t.nombre,
      ubicacion: t.ubicacion,
      jugadores: Number(t.jugadores),
      montoPremio: Number(t.montoPremio),
      fechaInicio: t.fechaInicio,
      fechaFin: t.fechaFin
    };

    this.torneosService.update(t.id_torneo, torneoMod).subscribe({
      next: () => {
        this.refrescarTorneoActual();
        this.cargarSedes();
        this.mostrarFeedback('success', 'Los cambios del torneo se guardaron.');
      },
      error: (e) => {
        console.error(e);
        this.mostrarFeedback('error', e.error?.error ?? 'No pudimos guardar los cambios. Revisá los datos e intentá de nuevo.');
      }
    });
  }

  actualizarFotoTorneo(foto: File): void {
    if (!this.torneoSeleccionado || this.fotoSubiendoTorneo) return;

    const idTorneo = this.torneoSeleccionado.id_torneo;

    this.fotoSubiendoTorneo = true;

    this.torneosService.updateFoto(idTorneo, foto).subscribe({
      next: (respuesta) => {
        this.fotoSubiendoTorneo = false;

        // Actualizamos el torneo que está abierto en el editor.
        this.torneoSeleccionado = {
          ...this.torneoSeleccionado,
          foto_torneo: respuesta.foto_torneo
        };

        // Actualizamos también el torneo del listado.
        this.torneos = this.torneos.map(t => t.id_torneo === idTorneo ? { ...t, foto_torneo: respuesta.foto_torneo } : t );

        this.mostrarFeedback('success', 'La foto del torneo se actualizó correctamente.');
      },
      error: (e) => {
        console.error(e);
        this.fotoSubiendoTorneo = false;

        this.mostrarFeedback(
          'error',
          e.error?.error ?? 'No pudimos actualizar la foto del torneo. Intentá de nuevo.'
        );
      }
    });
  }

  eliminarFotoTorneo(
    editor: {
      finalizarEliminacionFoto(): void;
      errorAlEliminarFoto(mensaje: string): void;
    }
  ): void {
    if (!this.torneoSeleccionado) return;

    const idTorneo = this.torneoSeleccionado.id_torneo;

    this.torneosService.removeFoto(idTorneo).subscribe({
      next: (respuesta) => {
        // Actualizamos el torneo abierto en el editor.
        this.torneoSeleccionado = {
          ...this.torneoSeleccionado,
          foto_torneo: respuesta.foto_torneo
        };

        // Actualizamos también el torneo del listado.
        this.torneos = this.torneos.map(t =>
          t.id_torneo === idTorneo
            ? { ...t, foto_torneo: respuesta.foto_torneo }
            : t
        );

        // Limpiamos el estado de eliminación en el componente hijo.
        editor.finalizarEliminacionFoto();

        this.mostrarFeedback(
          'success',
          'La foto del torneo se eliminó correctamente.'
        );
      },
      error: (e) => {
        console.error(e);

        const mensaje = e.error?.error
          ?? 'No pudimos eliminar la foto del torneo. Intentá de nuevo.';

        // El error se muestra dentro de la sección de fotografía.
        editor.errorAlEliminarFoto(mensaje);
      }
    });
  }

  agregarInscripcion(idTorneo: number): void {
    this.inscripcionesService.create({
      id_persona: this.authService.usuarioId!,
      id_torneo: idTorneo
    }).subscribe({
      next: () => {
        console.log('Inscripción exitosa');
        this.misInscripcionesRefresh++;
        this.mostrarFeedback('success', 'Te inscribiste al torneo.');
      },
      error: (e) => {
        console.error(e);
        this.mostrarFeedback('error', e.error?.error ?? 'No pudimos completar la inscripción. Intentá de nuevo.');
      }
    });
  }

  eliminarInscripcion(idInscripcion: number): void {
    this.inscripcionesService.remove(idInscripcion).subscribe({
      next: () => {
        this.refrescarTorneoActual();
        this.mostrarFeedback('success', 'Se eliminó la inscripción.');
      },
      error: (e) => {
        console.error(e);
        this.mostrarFeedback('error', e.error?.error ?? 'No pudimos eliminar la inscripción. Intentá de nuevo.');
      }
    });
  }

  crearTorneo(datos: { torneo: TorneoAlta; foto: File | null }): void {
    this.errorAlta.set(null);
    this.guardandoTorneo.set(true);

    this.torneosService.create(datos.torneo, datos.foto).subscribe({
        next: () => {
          this.guardandoTorneo.set(false);
          this.cargarTorneos();
          this.cargarSedes();
          this.mostrarFeedback('success', 'El torneo se creó correctamente.');
          this.toggleMenuTorneos();
        },
        error: (e) => {
          console.error(e);
          this.guardandoTorneo.set(false);
          this.errorAlta.set(e.error?.error ?? 'No pudimos crear el torneo. Revisá tu conexión e intentá de nuevo.');
        }
      });
  }

  eliminarTorneo(id: number): void {
    this.torneosService.remove(id).subscribe({
      next: () => {
        this.cargarTorneos();
        this.cargarSedes();
        this.mostrarFeedback('success', 'El torneo se eliminó correctamente.');
      },
      error: (e) => {
        console.error(e);
        this.mostrarFeedback('error', e.error?.error ?? 'No pudimos eliminar el torneo. Intentá de nuevo.');
      }
    });
  }

  iniciarSorteo(idTorneo: number): void {
    this.torneosService.iniciarSorteo(idTorneo).subscribe({
      next: () => {
        this.torneos = this.torneos.map(t => t.id_torneo === idTorneo ? { ...t, estado: 'en_curso' } : t );

        if (this.torneoSeleccionado?.id_torneo === idTorneo) {
          this.torneoSeleccionado = {
            ...this.torneoSeleccionado,
            estado: 'en_curso'
          };
        }

        this.obtenerPartidosDelTorneo(idTorneo);
        this.mostrarFeedback('success', 'Se generó el sorteo del torneo.');
      },
      error: (e) => {
        console.error(e);
        this.mostrarFeedback('error', e.error?.error ?? 'No se pudo generar el sorteo. Intentá de nuevo.');
      }
    });
  }

  obtenerCategoriaTorneoSeleccionado(id: number): void {
    this.categoriasService.getById(id).subscribe({
      next: (c) => {
        this.categoriaTorneoSeleccionado = c;
        console.log('CATEGORIA DEL TORNEO SELECCIONADO:', this.categoriaTorneoSeleccionado);
      },
      error: (e) => {
        console.error(e);
        this.mostrarFeedback('error', e.error?.error ?? 'No pudimos cargar la categoría de este torneo.');
      }
    });
  }

  nombreCategoriaPorId(idCategoria: number): string {
    return this.categorias.find(c => c.id_categoria === idCategoria)?.nombre ?? 'Categoría no disponible';
  }

  etiquetaEstadoTorneo(estado: Torneo['estado']): string {
    switch (estado) {
      case 'inscripcion_abierta': return 'Inscripciones abiertas';
      case 'en_curso': return 'En juego';
      case 'finalizado': return 'Torneo finalizado';
    }

    return 'Estado no disponible';
  }

  refrescarTorneoActual(): void {
    const id = this.torneoSeleccionado.id_torneo;

    this.cargarTorneos();

    this.obtenerTorneoPorId(id);
    this.obtenerJugadoresInscriptos(id);
    this.obtenerPartidosDelTorneo(id);

    this.cargarCategorias();
  }


  toggleMenuAltaTorneo(): void {
    this.errorAlta.set(null);
    this.guardandoTorneo.set(false);
    this.menu = 1;
  }

  abrirAltaCategoria(): void {
    if (!this.soyOrganizador()) return;
    void this.router.navigate(['/categorias']);
  }

  abrirPaginaClimatica(): void {
    this.router.navigate(['/weather']);
  }

  toggleMenuTorneos(): void {
    this.menu = 0;
  }

  toggleEditorTorneo(value: boolean): void {
    if (value && !this.torneoEditorHabilitado) {
      this.overflowAnterior = document.body.style.overflow;
      document.body.style.overflow = 'hidden';

    } else if (!value && this.torneoEditorHabilitado) {
      document.body.style.overflow = this.overflowAnterior ?? '';
      this.overflowAnterior = null;
    }

    this.torneoEditorHabilitado = value;
  }

  @HostListener('document:keydown.escape')
  cerrarEditorConEscape(): void {
    if (this.torneoEditorHabilitado) {
      this.toggleEditorTorneo(false);
    }
  }

  ngOnDestroy(): void {
    if (this.overflowAnterior !== null) {
      document.body.style.overflow = this.overflowAnterior;
    }
  }

  soyJugador(): boolean {
    return this.authService.esJugador();
  }

  soyOrganizador(): boolean {
    return this.authService.esOrganizador();
  }

  cambiarPagina(page: number): void {
    if (this.modoConsulta === 'filtro') {
      this.cargarTorneosFiltrados(page);
    } else {
      this.cargarTorneos(page);
    }
  }

  actualizarPartidos(partidos: PartidoDTO[]): void {
    this.partidos = partidos;

    if (!partidos.length) return;

    const ultimaRonda = Math.max(...partidos.map(p => p.numero_ronda));
    const final = partidos.filter(p => p.numero_ronda === ultimaRonda);

    if (final.length === 1 && final[0].ganador !== null) {
      this.obtenerTorneoPorId(this.torneoSeleccionado.id_torneo);
    }
  }

  reintentarCarga(): void {
    if (this.modoConsulta === 'filtro') {
      this.cargarTorneosFiltrados(this.paginaSolicitada);
    } else {
      this.cargarTorneos(this.paginaSolicitada);
    }
  }
}
