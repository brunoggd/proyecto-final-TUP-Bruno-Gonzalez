export interface Categoria {
    id_categoria: number;
    nombre: string;
    puntos_minimos: number;
    puntos_maximos: number | null;
    puntos_por_victoria: number;
    bono_semifinalista: number;
    bono_finalista: number;
    bono_campeon: number;
}

export type CategoriaInput = Omit<Categoria, 'id_categoria'>;
