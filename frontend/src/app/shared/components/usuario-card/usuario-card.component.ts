import { Component, inject, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { PersonaService } from '../../../core/services/persona.service';
import { PerfilPersona } from '../../../core/interfaces/persona.interface';
import { ThemeService } from '../../../core/services/theme.service';

@Component({
  selector: 'app-usuario-card',
  templateUrl: './usuario-card.component.html',
  styleUrl: './usuario-card.component.css'
})
export class UsuarioCardComponent implements OnInit {
  authService = inject(AuthService);
  private router = inject(Router);
  private personaService = inject(PersonaService);
  themeService = inject(ThemeService);

  rol_title: string = '';
  menuAbierto = false;
  modalPerfilAbierto = false;
  cargandoPerfil = false;
  guardandoPerfil = false;
  errorPerfil = '';
  nombre = '';
  apellido = '';
  fechaNacimiento = '';

  fotoPerfil: string | null = null;
  subiendoFoto = false;
  fotoSeleccionada: File | null = null;
  vistaPreviaFoto: string | null = null;

  eliminandoFoto = false;

  readonly fechaMaxima = new Date().toISOString().slice(0, 10);

  readonly urlBaseFotos = 'http://localhost:3000/uploads/';

  ngOnInit(): void {
    this.rol_title = 'rol-' + this.authService.rol + '-title';

    this.personaService.getMiPerfil().subscribe({
        next: (perfil) => {
            this.fotoPerfil = perfil.foto_perfil;
        }
    });
  }

  toggleMenu(): void {
    this.menuAbierto = !this.menuAbierto;
  }

  cerrarSesion(): void {
    this.menuAbierto = false;
    this.authService.logout();
    this.router.navigate(['/login']);
  }

  abrirPerfil(): void {
    this.menuAbierto = false;
    this.modalPerfilAbierto = true;
    this.cargandoPerfil = true;
    this.errorPerfil = '';

    this.personaService.getMiPerfil().subscribe({
      next: (perfil) => {
        this.cargarDatosPerfil(perfil);
        this.cargandoPerfil = false;
      },
      error: (error) => {
        this.errorPerfil = error.error?.error ?? 'No se pudieron cargar tus datos.';
        this.cargandoPerfil = false;
      }
    });
  }

  cerrarPerfil(): void {
    if (!this.guardandoPerfil && !this.subiendoFoto && !this.eliminandoFoto) {
        this.modalPerfilAbierto = false;
    }
  }

  get edad(): number | null {
    if (!this.fechaNacimiento) return null;
    const [year, month, day] = this.fechaNacimiento.split('-').map(Number);
    if (!year || !month || !day) return null;

    const hoy = new Date();
    let edad = hoy.getFullYear() - year;
    if (hoy.getMonth() + 1 < month || (hoy.getMonth() + 1 === month && hoy.getDate() < day)) edad--;
    return edad >= 0 ? edad : null;
  }

  guardarPerfil(): void {
    if (!this.nombre.trim() || !this.apellido.trim() || !this.fechaNacimiento || this.guardandoPerfil) return;

    this.guardandoPerfil = true;
    this.errorPerfil = '';
    this.personaService.updateMiPerfil({
      nombre: this.nombre.trim(),
      apellido: this.apellido.trim(),
      fecha_nacimiento: this.fechaNacimiento
    }).subscribe({
      next: (perfil) => {
        this.cargarDatosPerfil(perfil);
        this.authService.actualizarNombre(perfil.nombre);
        this.guardandoPerfil = false;
        this.modalPerfilAbierto = false;
      },
      error: (error) => {
        this.errorPerfil = error.error?.error ?? 'No se pudieron guardar los cambios.';
        this.guardandoPerfil = false;
      }
    });
  }

  private cargarDatosPerfil(perfil: PerfilPersona): void {
    this.nombre = perfil.nombre;
    this.apellido = perfil.apellido;
    this.fechaNacimiento = perfil.fecha_nacimiento;

    this.fotoPerfil = perfil.foto_perfil;
  }

  get fotoPerfilUrl(): string {
    return this.fotoPerfil ? this.urlBaseFotos + this.fotoPerfil : 'usuario.png';
  }

  seleccionarFoto(event: Event): void {
    const input = event.target as HTMLInputElement;
    const archivo = input.files?.[0];

    if (!archivo) return;

    this.fotoSeleccionada = archivo;

    const reader = new FileReader();

    reader.onload = () => {
      this.vistaPreviaFoto = reader.result as string;
    };

    reader.readAsDataURL(archivo);
  }

  subirFotoPerfil(): void {
    if (!this.fotoSeleccionada || this.subiendoFoto) return;

    this.subiendoFoto = true;
    this.errorPerfil = '';

    this.personaService.uploadFotoPerfil(this.fotoSeleccionada).subscribe({
      next: (respuesta) => {
        this.fotoPerfil = respuesta.foto_perfil;
        this.fotoSeleccionada = null;
        this.vistaPreviaFoto = null;
        this.subiendoFoto = false;
      },
      error: (error) => {
        this.errorPerfil = error.error?.mensaje ?? 'No se pudo actualizar la foto.';
        this.subiendoFoto = false;
      }
    });
  }

  alternarTema(): void {
    this.themeService.alternarTema();
  }

  usarFotoPredeterminada(event: Event): void {
    const imagen = event.target as HTMLImageElement;

    if (!imagen.src.endsWith('/usuario.png')) {
      imagen.src = 'usuario.png';
    }
  }

  eliminarFotoPerfil(): void {
    if (!this.fotoPerfil || this.eliminandoFoto || this.subiendoFoto) return;

    this.eliminandoFoto = true;
    this.errorPerfil = '';

    this.personaService.deleteFotoPerfil().subscribe({
      next: () => {
        this.fotoPerfil = null;
        this.fotoSeleccionada = null;
        this.vistaPreviaFoto = null;

        this.eliminandoFoto = false;
      },
      error: (error) => {
        this.errorPerfil = error.error?.error
          ?? 'No se pudo eliminar la foto de perfil.';

        this.eliminandoFoto = false;
      }
    });
  }
}
