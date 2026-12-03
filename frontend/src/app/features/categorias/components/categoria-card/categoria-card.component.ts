import { Component, Input } from '@angular/core';
import { Categoria } from '../../../../core/interfaces/categoria.interface';

@Component({
  selector: 'app-categoria-card',
  templateUrl: './categoria-card.component.html',
  styleUrl: './categoria-card.component.css'
})
export class CategoriaCardComponent {
  @Input() categoria!: Categoria;
}
