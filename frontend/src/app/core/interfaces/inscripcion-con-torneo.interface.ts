import type { Torneo } from './torneo.interface';

export interface InscripcionConTorneo {
    id_inscripcion: number;
    id_torneo: number;
    nombre: string;
    ubicacion: string;
    jugadores: number;
    montoPremio: number;
    fechaInicio: string;
    fechaFin: string;
    estado: Torneo['estado'];
    inscriptosActuales: number;
}
