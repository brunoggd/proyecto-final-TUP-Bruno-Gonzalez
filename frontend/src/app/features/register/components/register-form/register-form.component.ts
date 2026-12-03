import { Component, inject } from '@angular/core';
import { RegisterService } from '../../../../core/services/register.service';
import { Persona } from '../../../../core/interfaces/persona.interface';
import { FormBuilder, Validators } from '@angular/forms';
import { Router } from '@angular/router';

@Component({
  selector: 'app-register-form',
  templateUrl: './register-form.component.html',
  styleUrl: './register-form.component.css'
})
export class RegisterFormComponent {
  private registerService = inject(RegisterService);
  private fb = inject(FormBuilder);
  private router = inject(Router);

  readonly pasos = ['Datos personales', 'Acceso', 'Rol', 'Revisión'];
  pasoActual = 0;

  registerForm = this.fb.group({
    nombre: ['', Validators.required],
    apellido: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    contrasena: ['', [Validators.required, Validators.minLength(8)]],
    rol: ['', Validators.required],
    fecha_nacimiento: ['', Validators.required]
  });

  registrarse(): void {
    if (this.registerForm.invalid) {
      this.registerForm.markAllAsTouched();
      this.pasoActual = this.obtenerPrimerPasoInvalido();
      return;
    }

    if (this.registerForm.valid) {
      const persona: Omit<Persona, 'id_persona'> = {
        ...(this.registerForm.value as Omit<Persona, 'id_persona'>),
        estaJugandoUnTorneo: false,
        torneosGanados: 0
      } 
      this.registerService.register(persona).subscribe({
        next: (res) => {
          console.log('Registro exitoso:', res, persona);

          sessionStorage.setItem('token', res.token);

          this.router.navigate(['/torneos']);
        },
        error: (e) => {
          console.error(e);
        }
      });
    } else {
      console.log('Formulario inválido');
    }
  }

  avanzarPaso(): void {
    const controles = [
      [this.f.nombre, this.f.apellido, this.f.fecha_nacimiento],
      [this.f.email, this.f.contrasena],
      [this.f.rol],
      []
    ][this.pasoActual];

    controles.forEach(control => control.markAsTouched());
    if (controles.some(control => control.invalid)) return;

    this.pasoActual = Math.min(this.pasoActual + 1, this.pasos.length - 1);
  }

  volverPaso(): void {
    this.pasoActual = Math.max(this.pasoActual - 1, 0);
  }

  private obtenerPrimerPasoInvalido(): number {
    if (this.f.nombre.invalid || this.f.apellido.invalid || this.f.fecha_nacimiento.invalid) return 0;
    if (this.f.email.invalid || this.f.contrasena.invalid) return 1;
    if (this.f.rol.invalid) return 2;
    return 3;
  }

  get f() {
    return this.registerForm.controls;
  }
}
