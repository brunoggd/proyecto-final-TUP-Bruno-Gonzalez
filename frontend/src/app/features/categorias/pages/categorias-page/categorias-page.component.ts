import { Component, HostListener, OnDestroy, OnInit, inject } from '@angular/core';
import { Categoria, CategoriaInput } from '../../../../core/interfaces/categoria.interface';
import { CategoriaService } from '../../../../core/services/categoria.service';
import { AuthService } from '../../../../core/services/auth.service';

@Component({
  selector: 'app-categorias-page',
  templateUrl: './categorias-page.component.html',
  styleUrl: './categorias-page.component.css'
})
export class CategoriasPageComponent implements OnInit, OnDestroy {
  private readonly categoriaService = inject(CategoriaService);
  private readonly authService = inject(AuthService);

  categorias: Categoria[] = [];
  cargando = false;
  guardando = false;
  modalAltaAbierto = false;
  errorCarga: string | null = null;
  errorCreacion: string | null = null;
  mensajeExito: string | null = null;
  private overflowAnterior: string | null = null;

  ngOnInit(): void {
    this.cargarCategorias();
  }

  ngOnDestroy(): void {
    if (this.overflowAnterior !== null) document.body.style.overflow = this.overflowAnterior;
  }

  soyOrganizador(): boolean {
    return this.authService.esOrganizador();
  }

  cargarCategorias(): void {
    this.cargando = true;
    this.errorCarga = null;

    this.categoriaService.getAll().subscribe({
      next: (categorias) => {
        this.categorias = categorias;
        this.cargando = false;
      },
      error: (error) => {
        this.errorCarga = error.error?.error ?? 'No pudimos cargar las categorías. Intentá de nuevo.';
        this.cargando = false;
      }
    });
  }

  abrirModalAlta(): void {
    if (!this.soyOrganizador() || this.modalAltaAbierto) return;
    this.overflowAnterior = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    this.errorCreacion = null;
    this.modalAltaAbierto = true;
  }

  cerrarModalAlta(): void {
    if (this.guardando) return;
    this.modalAltaAbierto = false;
    this.errorCreacion = null;

    if (this.overflowAnterior !== null) {
      document.body.style.overflow = this.overflowAnterior;
      this.overflowAnterior = null;
    }

  }

  crearCategoria(datos: CategoriaInput): void {
    if (!this.soyOrganizador() || this.guardando) return;
    this.guardando = true;
    this.errorCreacion = null;
    this.mensajeExito = null;

    this.categoriaService.create(datos).subscribe({
      next: (categoria) => {
        this.categorias = [...this.categorias, categoria];
        this.guardando = false;
        this.modalAltaAbierto = false;
        this.mensajeExito = `Se creó la categoría ${categoria.nombre}.`;
        if (this.overflowAnterior !== null) {
          document.body.style.overflow = this.overflowAnterior;
          this.overflowAnterior = null;
        }
      },
      error: (error) => {
        this.errorCreacion = error.error?.error ?? 'No pudimos crear la categoría. Revisá los datos e intentá de nuevo.';
        this.guardando = false;
      }
    });
  }

  @HostListener('document:keydown.escape')
  cerrarConEscape(): void {
    if (this.modalAltaAbierto) this.cerrarModalAlta();
  }
}
