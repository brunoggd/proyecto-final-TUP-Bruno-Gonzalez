
import { Component, EventEmitter, inject, Input, OnDestroy, OnInit, Output } from '@angular/core';
import { PartidoDTO } from '../../../../core/interfaces/partido-dto.interface';
import { SetPartido } from '../../../../core/interfaces/set-partido.interface';
import { PartidoService } from '../../../../core/services/partido.service';
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-partido-card',
  templateUrl: './partido-card.component.html',
  styleUrl: './partido-card.component.css'
})
export class PartidoCardComponent implements OnInit, OnDestroy {
  @Input() partido!: PartidoDTO;
  @Input() idPartido!: number;
  @Input() seleccionado = false;
  @Input() soloLectura = false;

  @Output() seleccionar = new EventEmitter<number>();

  readonly urlBaseFotos = 'http://localhost:3000/uploads/';
  readonly fotoPredeterminada = 'usuario.png';

  sets: SetPartido[] = [];

  private partidosService = inject(PartidoService);
  private partidosSub!: Subscription;

  get fotoJugador1Url(): string {
    return this.partido?.foto_perfil_jugador1
      ? `${this.urlBaseFotos}${this.partido.foto_perfil_jugador1}`
      : this.fotoPredeterminada;
  }

  get fotoJugador2Url(): string {
    return this.partido?.foto_perfil_jugador2
      ? `${this.urlBaseFotos}${this.partido.foto_perfil_jugador2}`
      : this.fotoPredeterminada;
  }

  cargarSets(): void {
    this.partidosService.getSetsByMatch(this.partido.id_partido).subscribe({
      next: (d) => {
        this.sets = d;
      },
      error: (e) => {
        console.error(e);
      }
    });
  }

  usarFotoPredeterminada(event: Event): void {
    const imagen = event.target as HTMLImageElement;

    imagen.onerror = null;
    imagen.src = this.fotoPredeterminada;
  }

  ngOnInit(): void {
    this.cargarSets();

    this.partidosSub = this.partidosService.actualizacion$.subscribe(id => {
      if (id === this.partido.id_partido) {
        this.cargarSets();
      }
    });
  }

  seleccionarPartido(id: number): void {
    this.seleccionar.emit(id);
  }

  ngOnDestroy(): void {
    this.partidosSub?.unsubscribe();
  }
}
