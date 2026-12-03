import type { Request, Response } from "express";
import { inscripcionModel } from "../models/inscripcion.model";

type IdParams = { id: string };
type RequestConPersona = Request & {
    persona?: {
        id: number;
        rol: string;
    };
};

function parseId(value: string): number | null {
    const id = Number(value);
    return Number.isInteger(id) && id > 0 ? id : null;
}

// --- PAGINACION ---

const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 50;

function parseQueryInt(value: unknown): number | null {
    if (typeof value !== 'string' || !/^\d+$/.test(value)) {
        return null;
    }

    const number = Number(value);
    return Number.isSafeInteger(number) ? number : null;
}

function getPagination(query: Request['query']) {
    const limit = query.limit === undefined
        ? DEFAULT_LIMIT
        : parseQueryInt(query.limit);

    const offset = query.offset === undefined
        ? 0
        : parseQueryInt(query.offset);

    if (limit === null || limit < 1 || offset === null) {
        return null;
    }

    return {
        limit: Math.min(limit, MAX_LIMIT),
        offset
    };
}

export const getAll = async (_req: Request, res: Response) => {
    res.json(await inscripcionModel.findAll());
};

export const getById = async (req: Request<IdParams>, res: Response) => {
    const id = parseId(req.params.id);
    if (!id) {
        res.status(400).json({error: 'ID inválido'});
        return;
    }

    const inscripcion = await inscripcionModel.findById(id);
    if (!inscripcion) {
        res.status(404).json({error: 'Inscripción no encontrada'});
        return;
    }

    res.json(inscripcion);
};

export const getMine = async (req: RequestConPersona, res: Response) => {
    if (!req.persona) {
        res.status(401).json({ error: 'Usuario no autenticado' });
        return;
    }

    const pagination = getPagination(req.query);

    if (!pagination) {
        res.status(400).json({ error: 'Parámetros de paginación inválidos' });
        return;
    }

    const resultado = await inscripcionModel.findByPlayer(req.persona.id, pagination.limit, pagination.offset);

    res.json(resultado);
};

export const create = async (req: RequestConPersona, res: Response) => {
    if (!req.persona) {
        res.status(401).json({ error: 'Usuario no autenticado' });
        return;
    }

    const idTorneo = parseId(String(req.body?.id_torneo));

    if (!idTorneo) {
        res.status(400).json({ error: 'ID de torneo inválido' });
        return;
    }

    try {
        const nueva = await inscripcionModel.createIfAvailable(req.persona.id, idTorneo);
        res.status(201).json(nueva);

    } catch (error) {
        const code = error instanceof Error ? error.message : '';

        if (code === 'TORNEO_NO_EXISTE') {
            res.status(404).json({ error: 'Torneo no encontrado' });
            return;
        }

        if (code === 'TORNEO_COMPLETO') {
            res.status(409).json({ error: 'El torneo ya alcanzó el cupo de inscriptos' });
            return;
        }

        if (code === 'YA_INSCRIPTO') {
            res.status(409).json({ error: 'Ya estás inscripto en este torneo' });
            return;
        }

        if (code === 'INSCRIPCION_CERRADA') {
            res.status(409).json({ error: 'Las inscripciones de este torneo están cerradas' });
            return;
        }

        if (code === 'CATEGORIA_NO_CUMPLIDA') {
            res.status(409).json({ error: 'No reunís los puntos necesarios para inscribirte en esta categoría' });
            return;
        }

        if (code === 'JUGADOR_NO_VALIDO') {
            res.status(403).json({ error: 'Solo los jugadores pueden inscribirse en torneos' });
            return;
        }

        throw error;
    }
};

export const remove = async (req: Request<IdParams> & RequestConPersona, res: Response) => {
    const id = parseId(req.params.id);

    if (!id) {
        res.status(400).json({ error: 'ID inválido' });
        return;
    }

    if (!req.persona) {
        res.status(401).json({ error: 'Usuario no autenticado' });
        return;
    }

    const resultado = await inscripcionModel.removeIfRegistrationOpen(id, req.persona.id, req.persona.rol);

    if (resultado === 'NO_ENCONTRADO') {
        res.status(404).json({ error: 'Inscripción no encontrada' });
        return;
    }

    if (resultado === 'NO_AUTORIZADO') {
        res.status(403).json({ error: 'No tenés permiso para eliminar esta inscripción' });
        return;
    }

    if (resultado === 'INSCRIPCION_CERRADA') {
        res.status(409).json({
            error: 'No se puede eliminar la inscripción porque las inscripciones están cerradas'
        });
        return;
    }

    res.status(204).send();
};