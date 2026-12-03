export interface TorneoAlta {
    id_categoria: number;
    nombre: string;
    ubicacion: string;
    jugadores: number;
    formato_sets: 3 | 5;
    montoPremio: number;
    fechaInicio: string;
    fechaFin: string;
}

export type TorneoEdicion = Omit<TorneoAlta, 'formato_sets'>;
