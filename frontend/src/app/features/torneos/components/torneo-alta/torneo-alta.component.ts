import { Component, EventEmitter, inject, Input, OnInit, Output } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { CategoriaService } from '../../../../core/services/categoria.service';
import { TorneoAlta } from '../../../../core/interfaces/torneo-alta.interface';
import { Categoria } from '../../../../core/interfaces/categoria.interface';

@Component({
  selector: 'app-torneo-alta',
  templateUrl: './torneo-alta.component.html',
  styleUrl: './torneo-alta.component.css'
})
export class TorneoAltaComponent implements OnInit {
  @Output() crear = new EventEmitter<{torneo: TorneoAlta; foto: File | null;}>();
  @Output() salir = new EventEmitter<void>();
  @Input() errorCreacion: string | null = null;
  @Input() guardando = false;

  private categoriasService = inject(CategoriaService);
  categorias: Categoria[] = [];
  categoriasCargando = false;
  errorCategorias: string | null = null;
  readonly pasos = ['Básicos', 'Sede, cupo y formato', 'Fechas y premio', 'Revisión'];
  pasoActual = 0;

  fotoSeleccionada: File | null = null;
  vistaPreviaFoto: string | null = null;
  errorFoto: string | null = null;

  private fb = inject(FormBuilder);

  torneoForm = this.fb.group({
    nombre: ['',[Validators.required,Validators.minLength(3)]],
    ubicacion: ['',[Validators.required]],
    jugadores: [16,[Validators.required,Validators.min(16)]],
    formato_sets: [3, Validators.required],
    montoPremio: [0,[Validators.required,Validators.min(0)]],
    id_categoria: [0, [Validators.required, Validators.min(1)]],
    fechaInicio: ['',Validators.required],
    fechaFin: ['',Validators.required]
  });

  ngOnInit(): void {
    this.cargarCategorias();
  }

  cargarCategorias(): void {
    this.categoriasCargando = true;
    this.errorCategorias = null;

    this.categoriasService.getAll().subscribe({
      next: (d) => {
        this.categorias = d;
        this.categoriasCargando = false;
      },
      error: (e) => {
        console.error(e);
        this.errorCategorias = e.error?.error ?? 'No pudimos cargar las categorías. Intentá de nuevo.';
        this.categoriasCargando = false;
      }
    });
  }

  crearTorneo(): void {
    if (this.guardando) return;

    if (this.torneoForm.invalid) {
      this.torneoForm.markAllAsTouched();
      this.pasoActual = this.obtenerPrimerPasoInvalido();
      return;
    }

    if (this.fechasInvalidas()) {
      this.pasoActual = 2;
      this.f.fechaFin.markAsTouched();
      return;
    }

    const value = this.torneoForm.getRawValue();

    const torneo: TorneoAlta = {
      nombre: value.nombre ?? '',
      ubicacion: value.ubicacion ?? '',
      jugadores: Number(value.jugadores),
      formato_sets: value.formato_sets === 5 ? 5 : 3,
      montoPremio: Number(value.montoPremio),
      id_categoria: Number(value.id_categoria),
      fechaInicio: value.fechaInicio ?? '',
      fechaFin: value.fechaFin ?? ''
    };
    
    this.crear.emit({
      torneo,
      foto: this.fotoSeleccionada
    });
  }

  avanzarPaso(): void {
    if (!this.validarPasoActual()) return;
    this.pasoActual = Math.min(this.pasoActual + 1, this.pasos.length - 1);
  }

  volverPaso(): void {
    this.pasoActual = Math.max(this.pasoActual - 1, 0);
  }

  private validarPasoActual(): boolean {
    const controles = [
      [this.f.nombre, this.f.id_categoria],
      [this.f.ubicacion, this.f.jugadores, this.f.formato_sets],
      [this.f.fechaInicio, this.f.fechaFin, this.f.montoPremio],
      []
    ][this.pasoActual];

    controles.forEach(control => control.markAsTouched());

    if (controles.some(control => control.invalid)) return false;

    if (this.pasoActual === 2 && this.fechasInvalidas()) {
      this.f.fechaFin.markAsTouched();
      return false;
    }

    return true;
  }

  private obtenerPrimerPasoInvalido(): number {
    if (this.f.nombre.invalid || this.f.id_categoria.invalid) return 0;
    if (this.f.ubicacion.invalid || this.f.jugadores.invalid || this.f.formato_sets.invalid) return 1;
    if (this.f.fechaInicio.invalid || this.f.fechaFin.invalid || this.f.montoPremio.invalid || this.fechasInvalidas()) return 2;
    return 3;
  }

  fechasInvalidas(): boolean {
    const inicio = this.f.fechaInicio.value;
    const fin = this.f.fechaFin.value;
    return Boolean(inicio && fin && fin < inicio);
  }

  get categoriaSeleccionadaNombre(): string {
    const idCategoria = Number(this.f.id_categoria.value);
    return this.categorias.find(categoria => categoria.id_categoria === idCategoria)?.nombre ?? '—';
  }

  get f() {
    return this.torneoForm.controls;
  }

  salirDelMenuAlta(): void {
    this.salir.emit();
  }

  seleccionarFoto(event: Event): void {
    const input = event.target as HTMLInputElement;
    const archivo = input.files?.[0];

    if (!archivo) return;

    this.errorFoto = null;

    const formatosPermitidos = ['image/jpeg', 'image/png', 'image/webp'];

    if (!formatosPermitidos.includes(archivo.type)) {
      this.errorFoto = 'El formato debe ser JPG, PNG o WEBP.';
      input.value = '';
      return;
    }

    if (archivo.size > 5 * 1024 * 1024) {
      this.errorFoto = 'La imagen no puede superar los 5 MB.';
      input.value = '';
      return;
    }

    this.fotoSeleccionada = archivo;

    if (this.vistaPreviaFoto) {
      URL.revokeObjectURL(this.vistaPreviaFoto);
    }

    this.vistaPreviaFoto = URL.createObjectURL(archivo);
  }

  quitarFoto(): void {
    if (this.vistaPreviaFoto) {
      URL.revokeObjectURL(this.vistaPreviaFoto);
    }

    this.fotoSeleccionada = null;
    this.vistaPreviaFoto = null;
    this.errorFoto = null;
  }
}
