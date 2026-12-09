export interface Persona {
    id_persona: number;
    id_inscripcion?: number;
    nombre: string;
    apellido: string;
    contrasena: string;
    email: string;
    fecha_nacimiento: string;
    estaJugandoUnTorneo: boolean;
    torneosGanados: number;
    rol: string;
}

export interface PerfilPersona {
    id_persona: number;
    nombre: string;
    apellido: string;
    fecha_nacimiento: string;
    foto_perfil: string | null;
}
