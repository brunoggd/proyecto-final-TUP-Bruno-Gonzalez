import type { RowDataPacket, ResultSetHeader } from "mysql2/promise";
import { pool } from "../config/db";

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

export interface NombreCategoria {
    nombre: string;
}

export type CategoriaInput = Omit<Categoria, 'id_categoria'>;

interface CategoriaRow extends RowDataPacket, Categoria {};
interface NombreCategoriaRow extends RowDataPacket, NombreCategoria {};

export const categoriaModel = {
    async findAll(): Promise<Categoria[]> {
        const [rows] = await pool.query<CategoriaRow[]>(
            'SELECT * FROM categorias'
        );
        return rows;
    },

    async getNames(): Promise<NombreCategoria[]> {
        const [rows] = await pool.query<NombreCategoriaRow[]>('SELECT DISTINCT nombre FROM categorias');
        return rows;
    },

    async findById(id: number): Promise<Categoria | null> {
        const [rows] = await pool.query<CategoriaRow[]>(
            'SELECT * FROM categorias WHERE id_categoria = ?', [id]
        );
        return rows[0] ?? null;
    },

    async create(data: CategoriaInput): Promise<Categoria> {
        const [result] = await pool.query<ResultSetHeader>(
            'INSERT INTO categorias(nombre, puntos_minimos, puntos_maximos, puntos_por_victoria, bono_semifinalista, bono_finalista, bono_campeon) VALUES(?, ?, ?, ?, ?, ?, ?)', 
            [
                data.nombre, 
                data.puntos_minimos, 
                data.puntos_maximos, 
                data.puntos_por_victoria, 
                data.bono_semifinalista, 
                data.bono_finalista, 
                data.bono_campeon
            ]
        );
        return {
            id_categoria: result.insertId,
            ...data
        }
    },

    async update(id: number, data: CategoriaInput): Promise<boolean> {
        const connection = await pool.getConnection();

        try {
            await connection.beginTransaction();

            const [categorias] = await connection.query<RowDataPacket[]>(
                `SELECT id_categoria FROM categorias WHERE id_categoria = ? FOR UPDATE`,
                [id]
            );

            if (categorias.length === 0) {
                await connection.rollback();
                return false;
            }

            const [torneosActivos] = await connection.query<RowDataPacket[]>(
                `SELECT id_torneo FROM torneos WHERE id_categoria = ? AND estado IN ('inscripcion_abierta', 'en_curso') LIMIT 1 FOR UPDATE`, [id]
            );

            if (torneosActivos.length > 0) {
                throw new Error('CATEGORIA_EN_USO');
            }

            await connection.query<ResultSetHeader>(
                `UPDATE categorias SET nombre = ?, puntos_minimos = ?, puntos_maximos = ?, puntos_por_victoria = ?, bono_semifinalista = ?, bono_finalista = ?, bono_campeon = ? WHERE id_categoria = ?`,
                [
                    data.nombre,
                    data.puntos_minimos,
                    data.puntos_maximos,
                    data.puntos_por_victoria,
                    data.bono_semifinalista,
                    data.bono_finalista,
                    data.bono_campeon,
                    id
                ]
            );

            await connection.commit();
            return true;
        } catch (error) {
            await connection.rollback();
            throw error;
        } finally {
            connection.release();
        }
    },

    async remove(id: number): Promise<boolean> {
        const [result] = await pool.query<ResultSetHeader>(
            'DELETE FROM categorias WHERE id_categoria = ?', [id]
        );
        return result.affectedRows > 0;
    },

    async findByTournament(idTorneo: number): Promise<Categoria | null> {
        const [rows] = await pool.query<CategoriaRow[]>(
                `SELECT
                    c.*
                FROM categorias c
                INNER JOIN torneos t
                    ON t.id_categoria = c.id_categoria
                WHERE t.id_torneo = ?`,
                [idTorneo]
            );

        return rows[0] ?? null;
    }
}
