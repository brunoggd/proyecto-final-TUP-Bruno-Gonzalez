
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { JugadorInscripto } from '../../../../core/interfaces/jugador-inscripto';

@Component({
  selector: 'app-torneo-jugador-inscripto-card',
  templateUrl: './torneo-jugador-inscripto-card.component.html',
  styleUrl: './torneo-jugador-inscripto-card.component.css'
})
export class TorneoJugadorInscriptoCardComponent {
  @Input() jugador!: JugadorInscripto;
  @Input() sePuedeBorrar: boolean = true;

  @Output() eliminarJugador = new EventEmitter<number>();

  readonly urlBaseFotos = 'http://localhost:3000/uploads/';
  readonly fotoPredeterminada = 'usuario.png';

  fotoPerfilUrl = this.fotoPredeterminada;

  ngOnChanges(): void {
    this.fotoPerfilUrl = this.jugador?.foto_perfil
      ? `${this.urlBaseFotos}${this.jugador.foto_perfil}`
      : this.fotoPredeterminada;
  }

  usarFotoPredeterminada(): void {
    this.fotoPerfilUrl = this.fotoPredeterminada;
  }

  eliminar(): void {
    this.eliminarJugador.emit(this.jugador.id_inscripcion);
  }
}
