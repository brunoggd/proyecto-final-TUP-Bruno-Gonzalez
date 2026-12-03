import type { RowDataPacket, ResultSetHeader } from "mysql2/promise";
import { pool } from "../config/db";

export interface Inscripcion {
    id_inscripcion: number;
    id_persona: number;
    id_torneo: number;
}

export interface InscripcionConTorneo {
    id_inscripcion: number;
    id_torneo: number;
    nombre: string;
    ubicacion: string;
    jugadores: number;
    montoPremio: number;
    fechaInicio: string;
    fechaFin: string;
    estado: 'inscripcion_abierta' | 'en_curso' | 'finalizado';
    inscriptosActuales: number;
}

interface InscripcionRow extends RowDataPacket, Inscripcion {}
interface InscripcionConTorneoRow extends RowDataPacket, InscripcionConTorneo {}

export const inscripcionModel = {
    async findAll(): Promise<Inscripcion[]> {
        const [rows] = await pool.query<InscripcionRow[]>(
            'SELECT id_inscripcion, id_persona, id_torneo FROM inscripciones'
        );
        return rows;
    },

    async findById(id: number): Promise<Inscripcion | null> {
        const [rows] = await pool.query<InscripcionRow[]>(
            'SELECT id_inscripcion, id_persona, id_torneo FROM inscripciones WHERE id_inscripcion = ?', [id]
        );
        return rows[0] ?? null;
    },

    async findByPlayer(idPersona: number, limit: number, offset: number): Promise<{ data: InscripcionConTorneo[]; total: number }> {
        const [rows] = await pool.query<InscripcionConTorneoRow[]>(
            `SELECT
                i.id_inscripcion,
                t.id_torneo,
                t.nombre,
                t.ubicacion,
                t.jugadores,
                t.montoPremio,
                DATE_FORMAT(t.fechaInicio, '%Y-%m-%d') AS fechaInicio,
                DATE_FORMAT(t.fechaFin, '%Y-%m-%d') AS fechaFin,
                t.estado,
                CAST((
                    SELECT COUNT(*)
                    FROM inscripciones ins
                    WHERE ins.id_torneo = t.id_torneo
                ) AS UNSIGNED) AS inscriptosActuales
            FROM inscripciones i
            INNER JOIN torneos t
                ON t.id_torneo = i.id_torneo
            WHERE i.id_persona = ?
            ORDER BY t.fechaInicio DESC, t.id_torneo DESC
            LIMIT ? OFFSET ?`,
            [idPersona, limit, offset]
        );

        const [countRows] = await pool.query<RowDataPacket[]>(
            `SELECT COUNT(*) AS total FROM inscripciones WHERE id_persona = ?`, [idPersona]
        );

        return {
            data: rows.map(row => ({
                ...row,
                jugadores: Number(row.jugadores),
                montoPremio: Number(row.montoPremio),
                inscriptosActuales: Number(row.inscriptosActuales)
            })),
            total: Number(countRows[0].total)
        };
    },

    async exists(idPersona: number, idTorneo: number): Promise<boolean> {
        const [rows] = await pool.query<RowDataPacket[]>(
            `SELECT 1
            FROM inscripciones
            WHERE id_persona = ?
            AND id_torneo = ?
            LIMIT 1`,
            [
                idPersona,
                idTorneo
            ]
        );

        return rows.length > 0;
    },

    async createIfAvailable(idPersona: number, idTorneo: number): Promise<Inscripcion> {
        const connection = await pool.getConnection();

        try {
            await connection.beginTransaction();

            const [torneos] = await connection.query<RowDataPacket[]>(
                `SELECT
                    t.jugadores,
                    t.estado,
                    c.puntos_minimos,
                    c.puntos_maximos
                FROM torneos t
                INNER JOIN categorias c ON c.id_categoria = t.id_categoria
                WHERE t.id_torneo = ?
                FOR UPDATE`,
                [idTorneo]
            );

            if (torneos.length === 0) {
                throw new Error('TORNEO_NO_EXISTE');
            }

            if (torneos[0].estado !== 'inscripcion_abierta') {
                throw new Error('INSCRIPCION_CERRADA');
            }

            const [duplicada] = await connection.query<RowDataPacket[]>(
                `SELECT 1 FROM inscripciones WHERE id_persona = ? AND id_torneo = ? LIMIT 1`, [idPersona, idTorneo]
            );

            if (duplicada.length > 0) {
                throw new Error('YA_INSCRIPTO');
            }

            const [jugadores] = await connection.query<RowDataPacket[]>(
                `SELECT 
                    p.puntos, 
                    r.nombre AS rol
                FROM personas p
                INNER JOIN roles r ON r.id_persona = p.id_persona
                WHERE p.id_persona = ?
                FOR UPDATE`,
                [idPersona]
            );

            if (jugadores.length === 0 || jugadores[0].rol !== 'jugador') {
                throw new Error('JUGADOR_NO_VALIDO');
            }

            const puntos = Number(jugadores[0].puntos);
            const puntosMinimos = Number(torneos[0].puntos_minimos);
            const puntosMaximos = torneos[0].puntos_maximos;

            if (
                puntos < puntosMinimos ||
                (puntosMaximos !== null && puntos > Number(puntosMaximos))
            ) {
                throw new Error('CATEGORIA_NO_CUMPLIDA');
            }

            const capacidad = Number(torneos[0].jugadores);

            const [inscripciones] = await connection.query<RowDataPacket[]>(
                `SELECT COUNT(*) AS total FROM inscripciones WHERE id_torneo = ?`, [idTorneo]
            );

            if (Number(inscripciones[0].total) >= capacidad) {
                throw new Error('TORNEO_COMPLETO');
            }

            const [result] = await connection.query<ResultSetHeader>(
                `INSERT INTO inscripciones (id_persona, id_torneo) VALUES (?, ?)`, [idPersona, idTorneo]
            );

            await connection.commit();

            return {
                id_inscripcion: result.insertId,
                id_persona: idPersona,
                id_torneo: idTorneo
            };
        } catch (error) {
            await connection.rollback();
            throw error;
        } finally {
            connection.release();
        }
    },

    async removeIfRegistrationOpen(idInscripcion: number, idPersona: number, rol: string
    ): Promise<| 'NO_ENCONTRADO' | 'NO_AUTORIZADO' | 'INSCRIPCION_CERRADA' | 'INSCRIPCION_ELIMINADA'> {
        const connection = await pool.getConnection();

        try {
            await connection.beginTransaction();

            // Averigua el torneo asociado a la inscripción.
            const [referencias] = await connection.query<RowDataPacket[]>(
                `SELECT id_torneo FROM inscripciones WHERE id_inscripcion = ?`, [idInscripcion]
            );

            if (referencias.length === 0) {
                await connection.rollback();
                return 'NO_ENCONTRADO';
            }

            const idTorneo = Number(referencias[0].id_torneo);

            // Bloquea el torneo para evitar que el sorteo y la cancelación
            // cambien su estado al mismo tiempo.
            const [torneos] = await connection.query<RowDataPacket[]>(
                `SELECT id_creador, estado FROM torneos WHERE id_torneo = ? FOR UPDATE`, [idTorneo]
            );

            if (torneos.length === 0) {
                await connection.rollback();
                return 'NO_ENCONTRADO';
            }

            // Vuelve a comprobar la inscripción mientras está bloqueada.
            const [inscripciones] = await connection.query<RowDataPacket[]>(
                `SELECT id_persona FROM inscripciones WHERE id_inscripcion = ? FOR UPDATE`, [idInscripcion]
            );

            if (inscripciones.length === 0) {
                await connection.rollback();
                return 'NO_ENCONTRADO';
            }

            const idJugadorInscripto = Number(inscripciones[0].id_persona);
            const idOrganizador = Number(torneos[0].id_creador);

            const autorizado =
                (rol === 'jugador' && idJugadorInscripto === idPersona) ||
                (rol === 'organizador' && idOrganizador === idPersona);

            if (!autorizado) {
                await connection.rollback();
                return 'NO_AUTORIZADO';
            }

            if (torneos[0].estado !== 'inscripcion_abierta') {
                await connection.rollback();
                return 'INSCRIPCION_CERRADA';
            }

            const [resultado] = await connection.query<ResultSetHeader>(
                `DELETE FROM inscripciones WHERE id_inscripcion = ?`, [idInscripcion]
            );

            if (resultado.affectedRows === 0) {
                await connection.rollback();
                return 'NO_ENCONTRADO';
            }

            await connection.commit();
            return 'INSCRIPCION_ELIMINADA';
            
        } catch (error) {
            await connection.rollback();
            throw error;
        } finally {
            connection.release();
        }
    },
}