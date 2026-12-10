export interface JugadorInscripto {
    id_inscripcion: number;
    id_persona: number;
    nombre: string;
    apellido: string;
    email: string;

    foto_perfil?: string | null;
}