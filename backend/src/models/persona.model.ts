import type { RowDataPacket, ResultSetHeader } from "mysql2/promise";
import { db } from "../config/db";

export interface Persona {
    id_persona: number;
    nombre: string;
    apellido: string;
    contrasena: string;
    email: string;
    fecha_nacimiento: Date;
    estaJugandoUnTorneo: boolean;
    torneosGanados: number;
    puntos: number;
    rol: string;

    foto_perfil: string | null;
}

export type PersonaInput = Omit<Persona, 'id_persona' | 'rol' | 'puntos' | 'foto_perfil'>;

export interface PerfilPersona {
    id_persona: number;
    nombre: string;
    apellido: string;
    fecha_nacimiento: string;
    puntos: number;

    foto_perfil: string | null;
}

export type PerfilPersonaInput = Pick<PerfilPersona, 'nombre' | 'apellido' | 'fecha_nacimiento'>;

interface PersonaRow extends RowDataPacket, Persona {};
interface PerfilPersonaRow extends RowDataPacket, PerfilPersona {};

export const personaModel = {
    async findAll(): Promise<Persona[]> {
        const [rows] = await db.query<PersonaRow[]>(
            'SELECT p.*, r.nombre AS rol FROM personas p LEFT JOIN roles r ON p.id_persona = r.id_persona'
        );
        return rows;
    },

    async findById(id: number): Promise<Persona | null> {
        const [rows] = await db.query<PersonaRow[]>(
            'SELECT p.*, r.nombre AS rol FROM personas p LEFT JOIN roles r ON p.id_persona = r.id_persona WHERE p.id_persona = ?', 
            [id]
        );
        return rows[0] ?? null;
    },

    async findPerfilById(id: number): Promise<PerfilPersona | null> {
        const [rows] = await db.query<PerfilPersonaRow[]>(
            `SELECT id_persona, nombre, apellido, DATE_FORMAT(fecha_nacimiento, '%Y-%m-%d') AS fecha_nacimiento, puntos, foto_perfil FROM personas WHERE id_persona = ?`, [id]
        );
        return rows[0] ?? null;
    },

    async updatePerfil(id: number, data: PerfilPersonaInput): Promise<boolean> {
        const [result] = await db.query<ResultSetHeader>(
            `UPDATE personas SET nombre = ?, apellido = ?, fecha_nacimiento = ? WHERE id_persona = ?`, [data.nombre, data.apellido, data.fecha_nacimiento, id]
        );
        if (result.affectedRows > 0) return true;

        // MySQL puede reportar cero filas afectadas cuando los valores no cambiaron.
        const [rows] = await db.query<RowDataPacket[]>(
            'SELECT 1 FROM personas WHERE id_persona = ? LIMIT 1',
            [id]
        );
        return rows.length > 0;
    },

    async findByEmail(email: string): Promise<Persona | null> {
        const [rows] = await db.query<PersonaRow[]>(
            'SELECT p.*, r.nombre AS rol FROM personas p LEFT JOIN roles r ON p.id_persona = r.id_persona WHERE p.email = ?', 
            [email]
        );
        return rows[0] ?? null;
    },

    async create(data: PersonaInput): Promise<Persona> {
        const [result] = await db.query<ResultSetHeader>(
            'INSERT INTO personas(nombre, apellido, contrasena, email, fecha_nacimiento, estaJugandoUnTorneo, torneosGanados) VALUES(?, ?, ?, ?, ?, ?, ?)', 
            [
                data.nombre, 
                data.apellido, 
                data.contrasena,
                data.email, 
                data.fecha_nacimiento, 
                Number(data.estaJugandoUnTorneo), 
                data.torneosGanados
            ]
        );
        return {
            id_persona: result.insertId,
            ...data,
            puntos: 0,
            rol: '',
            foto_perfil: null
        }
    },

    async update(id: number, data: PersonaInput): Promise<boolean> {
        const [result] = await db.query<ResultSetHeader>(
            'UPDATE personas SET nombre = ?, apellido = ?, contrasena = ?, email = ?, fecha_nacimiento = ?, estaJugandoUnTorneo = ?, torneosGanados = ? WHERE id_persona = ?', 
            [
                data.nombre, 
                data.apellido, 
                data.contrasena,
                data.email, 
                data.fecha_nacimiento, 
                Number(data.estaJugandoUnTorneo), 
                data.torneosGanados,
                id
            ]
        );
        return result.affectedRows > 0;
    },

    async remove(id: number): Promise<boolean> {
        const [result] = await db.query<ResultSetHeader>(
            'DELETE FROM personas WHERE id_persona = ?', [id]
        );
        return result.affectedRows > 0;
    },

    async updateFotoPerfil(id: number, fotoPerfil: string): Promise<boolean> {
        const [result] = await db.query<ResultSetHeader>('UPDATE personas SET foto_perfil = ? WHERE id_persona = ?', [fotoPerfil, id]);

        return result.affectedRows > 0;
    },

    async removeFotoPerfil(id: number): Promise<boolean> {
        const [result] = await db.query<ResultSetHeader>(
            'UPDATE personas SET foto_perfil = NULL WHERE id_persona = ?',
            [id]
        );

        if (result.affectedRows > 0) return true;

        // MySQL puede devolver cero filas afectadas si la foto ya era NULL.
        const [rows] = await db.query<RowDataPacket[]>(
            'SELECT 1 FROM personas WHERE id_persona = ? LIMIT 1',
            [id]
        );

        return rows.length > 0;
    },
}
