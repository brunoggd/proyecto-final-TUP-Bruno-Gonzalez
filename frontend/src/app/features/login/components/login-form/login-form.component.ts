import { Component, inject, signal } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { LoginService } from '../../../../core/services/login.service';
import { ActivatedRoute, Router } from '@angular/router';

import { HttpErrorResponse } from '@angular/common/http';

interface LoginInfo {
  email: string;
  contrasena: string;
}

@Component({
  selector: 'app-login-form',
  templateUrl: './login-form.component.html',
  styleUrls: ['./login-form.component.css']
})
export class LoginFormComponent {
  private loginService = inject(LoginService);
  private fb = inject(FormBuilder);
  private router = inject(Router);
  private route = inject(ActivatedRoute);

  readonly error = signal<string | null>(null);
  readonly sesionVencida = this.route.snapshot.queryParamMap.get('sessionExpired') === 'true';

  loginForm = this.fb.group({
    email: this.fb.nonNullable.control('', [Validators.required, Validators.email]),
    contrasena: this.fb.nonNullable.control('', Validators.required)
  });

  iniciarSesion(): void {
    if (this.loginForm.valid) {
      this.error.set(null);

      const login = this.loginForm.value as LoginInfo;

      this.loginService.login(login).subscribe({
        next: (res) => {
          sessionStorage.setItem('token', res.token);
          this.router.navigate(['/torneos']);
        },
        error: (e: HttpErrorResponse) => {
          const mensaje = e.error?.mensaje || 'No se pudo iniciar sesión. Verificá tu email y contraseña.';

          this.error.set(mensaje);
          console.error('Error al iniciar sesión:', e);
        }
      });
    } else {
      this.loginForm.markAllAsTouched();
    }
  }
}
