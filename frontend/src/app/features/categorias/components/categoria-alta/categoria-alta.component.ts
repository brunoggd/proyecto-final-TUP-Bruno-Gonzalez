import { Component, EventEmitter, Input, Output, inject } from '@angular/core';
import { AbstractControl, FormBuilder, ValidationErrors, Validators } from '@angular/forms';
import { CategoriaInput } from '../../../../core/interfaces/categoria.interface';

@Component({
  selector: 'app-categoria-alta',
  templateUrl: './categoria-alta.component.html',
  styleUrl: './categoria-alta.component.css'
})
export class CategoriaAltaComponent {
  @Input() guardando = false;
  @Input() errorCreacion: string | null = null;

  @Output() crear = new EventEmitter<CategoriaInput>();
  @Output() cancelar = new EventEmitter<void>();

  private readonly fb = inject(FormBuilder);

  readonly categoriaForm = this.fb.group({
    nombre: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(25)]],
    puntos_minimos: [0, [Validators.required, Validators.min(0), this.enteroNoNegativo]],
    puntos_maximos: [null as number | null, [Validators.min(0), this.enteroNoNegativo]],
    puntos_por_victoria: [0, [Validators.required, Validators.min(0), this.enteroNoNegativo]],
    bono_semifinalista: [0, [Validators.required, Validators.min(0), this.enteroNoNegativo]],
    bono_finalista: [0, [Validators.required, Validators.min(0), this.enteroNoNegativo]],
    bono_campeon: [0, [Validators.required, Validators.min(0), this.enteroNoNegativo]]
  }, { validators: this.validarRangoPuntos });

  get f() {
    return this.categoriaForm.controls;
  }

  crearCategoria(): void {
    if (this.categoriaForm.invalid || this.guardando) {
      this.categoriaForm.markAllAsTouched();
      return;
    }

    const datos = this.categoriaForm.getRawValue();
    const categoria: CategoriaInput = {
      nombre: datos.nombre!.trim(),
      puntos_minimos: Number(datos.puntos_minimos),
      puntos_maximos: datos.puntos_maximos === null ? null : Number(datos.puntos_maximos),
      puntos_por_victoria: Number(datos.puntos_por_victoria),
      bono_semifinalista: Number(datos.bono_semifinalista),
      bono_finalista: Number(datos.bono_finalista),
      bono_campeon: Number(datos.bono_campeon)
    };

    this.crear.emit(categoria);
  }

  cancelarAlta(): void {
    if (!this.guardando) this.cancelar.emit();
  }

  private enteroNoNegativo(control: AbstractControl): ValidationErrors | null {
    if (control.value === null || control.value === '') return null;
    const valor = Number(control.value);
    return Number.isInteger(valor) && valor >= 0 ? null : { enteroNoNegativo: true };
  }

  private validarRangoPuntos(control: AbstractControl): ValidationErrors | null {
    const minimo = Number(control.get('puntos_minimos')?.value);
    const maximo = control.get('puntos_maximos')?.value;

    if (maximo === null || maximo === '') return null;
    return Number(maximo) >= minimo ? null : { rangoPuntosInvalido: true };
  }
}
