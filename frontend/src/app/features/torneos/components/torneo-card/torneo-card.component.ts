import { Component, EventEmitter, inject, Input, Output } from '@angular/core';
import { Torneo } from '../../../../core/interfaces/torneo.interface';
import { AuthService } from '../../../../core/services/auth.service';

@Component({
  selector: 'app-torneo-card',
  templateUrl: './torneo-card.component.html',
  styleUrl: './torneo-card.component.css'
})
export class TorneoCardComponent {
  @Input() torneo!: Torneo;
  @Input() esMiTorneo!: boolean;
  @Input() nombreCategoria = '';

  @Output() torneoSeleccionado = new EventEmitter<Torneo>();
  @Output() eliminar = new EventEmitter<number>();
  @Output() anotarse = new EventEmitter<number>();

  private authService = inject(AuthService);

  readonly urlBaseFotos = 'http://localhost:3000/uploads/';

  soyJugador(): boolean {
    return this.authService.esJugador();
  }

  soyOrganizador(): boolean {
    return this.authService.esOrganizador();
  }

  seleccionar() {
    this.torneoSeleccionado.emit(this.torneo);
  }

  eliminarTorneo(): void {
    this.eliminar.emit(this.torneo.id_torneo);
  }

  anotarseAlTorneo(): void {
    this.anotarse.emit(this.torneo.id_torneo);
  }

  get fotoTorneoUrl(): string {
    return this.torneo.foto_torneo ? this.urlBaseFotos + this.torneo.foto_torneo : 'tournamentLogo.png';
  }

  usarFotoPredeterminada(event: Event): void {
    const imagen = event.target as HTMLImageElement;

    if (!imagen.src.endsWith('/tournamentLogo.png')) {
      imagen.src = 'tournamentLogo.png';
    }
  }
}
