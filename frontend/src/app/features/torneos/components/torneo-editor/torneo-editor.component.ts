import { Component, EventEmitter, Input, OnChanges, OnInit, Output, SimpleChanges } from '@angular/core';
import { Torneo } from '../../../../core/interfaces/torneo.interface';
import { CampoEditado } from '../../../../core/interfaces/campo-editado.interface';
import { JugadorInscripto } from '../../../../core/interfaces/jugador-inscripto';
import { PartidoDTO } from '../../../../core/interfaces/partido-dto.interface';
import { Categoria } from '../../../../core/interfaces/categoria.interface';

@Component({
  selector: 'app-torneo-editor',
  templateUrl: './torneo-editor.component.html',
  styleUrl: './torneo-editor.component.css'
})
export class TorneoEditorComponent implements OnInit, OnChanges {
  @Input() torneo!: Torneo;
  @Input() jugadoresInscriptos!: JugadorInscripto[];
  @Input() partidos!: PartidoDTO[];

  @Input() categorias!: Categoria[];

  @Input() subiendoFoto = false;

  torneoEditado!: Torneo;

  @Output() torneoModificado = new EventEmitter<Torneo>();
  @Output() inscripcionEliminada = new EventEmitter<number>();
  @Output() iniciarSorteo = new EventEmitter<number>();

  @Output() partidosActualizados = new EventEmitter<PartidoDTO[]>();

  @Output() volver = new EventEmitter<boolean>();

  @Output() fotoModificada = new EventEmitter<File>();
  @Output() fotoEliminada = new EventEmitter<void>();

  fotoSeleccionada: File | null = null;
  vistaPreviaFoto: string | null = null;
  errorFoto = '';

  eliminandoFoto = false;

  readonly urlBaseFotos = 'http://localhost:3000/uploads/';

  menu: number = 0;

  ngOnInit(): void {
    this.torneoEditado = { ...this.torneo };
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['torneo'] && this.torneo) {
      this.torneoEditado = { ...this.torneo };

      if (this.fotoSeleccionada) {
        this.fotoSeleccionada = null;
      }

      if (this.vistaPreviaFoto) {
        URL.revokeObjectURL(this.vistaPreviaFoto);
        this.vistaPreviaFoto = null;
      }

      this.errorFoto = '';
    }
  }

  modificarTorneo(e: CampoEditado): void {
    this.torneoEditado = {
      ...this.torneoEditado,
      [e.campo]: e.valor
    };

    // console.log('TORNEO EDITADO:', this.torneoEditado);

    this.torneoModificado.emit(this.torneoEditado);
  }

  eliminarInscripcion(id_inscripcion: number): void {
    this.inscripcionEliminada.emit(id_inscripcion);
  }

  toggleMenuPartidos(): void {
    this.menu = 1;
  }

  toggleMenuTorneo(): void {
    this.menu = 0;
  }

  volverAlMostradorDePartidos(): void {
    this.volver.emit(false);
  }

  emitirSolicitudSorteo(): void {
    this.iniciarSorteo.emit(this.torneo.id_torneo);
  }

  actualizarPartidos(partidos: PartidoDTO[]): void {
    this.partidosActualizados.emit(partidos);
  }

  seleccionarFoto(event: Event): void {
    const input = event.target as HTMLInputElement;
    const archivo = input.files?.[0];

    if (!archivo) return;

    this.errorFoto = '';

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

  guardarFoto(): void {
    if (!this.fotoSeleccionada || this.subiendoFoto) return;

    this.fotoModificada.emit(this.fotoSeleccionada);
  }

  eliminarFoto(): void {
    if (!this.torneo.foto_torneo || this.subiendoFoto || this.eliminandoFoto) {
      return;
    }

    this.errorFoto = '';
    this.eliminandoFoto = true;

    this.fotoEliminada.emit();
  }

  usarFotoPredeterminada(event: Event): void {
    const imagen = event.target as HTMLImageElement;

    if (!imagen.src.endsWith('/tournamentLogo.png')) {
      imagen.src = 'tournamentLogo.png';
    }
  }

  finalizarEliminacionFoto(): void {
    this.eliminandoFoto = false;
    this.fotoSeleccionada = null;

    if (this.vistaPreviaFoto) {
      URL.revokeObjectURL(this.vistaPreviaFoto);
      this.vistaPreviaFoto = null;
    }
  }

  errorAlEliminarFoto(mensaje: string): void {
    this.errorFoto = mensaje;
    this.eliminandoFoto = false;
  }
}
