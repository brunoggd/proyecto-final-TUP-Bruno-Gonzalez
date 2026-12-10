import type { Request, Response } from "express";
import { torneoModel, type EstadoTorneo, type TorneoInput, type TorneoCreateInput, type FormatoSets } from "../models/torneo.model";

import { randomUUID } from "node:crypto";
import path from "node:path";
import { writeFile, unlink } from "node:fs/promises";
import sharp from "sharp";

type RequestConPersona = Request & {
    persona?: {
        id: number;
        rol: string;
    };
};

type IdParams = { id: string };

function parseId(value: string): number | null {
    const id = Number(value);
    return Number.isInteger(id) && id > 0 ? id : null;
}

const CUPOS_PERMITIDOS = [16, 32, 64];

const carpetaUploads = path.join(process.cwd(), "uploads");

function isCupoValido(value: unknown): boolean {
    const cupo = Number(value);
    return Number.isInteger(cupo) && CUPOS_PERMITIDOS.includes(cupo);
}

function isTorneoInput(body: any): body is TorneoInput {
    return (
        Number.isInteger(Number(body?.id_categoria)) &&
        Number(body.id_categoria) > 0 &&
        
        typeof body?.nombre === 'string' &&
        body.nombre.trim() !== '' &&

        typeof body?.ubicacion === 'string' &&
        body.ubicacion.trim() !== '' &&

        isCupoValido(body?.jugadores) &&

        Number.isInteger(Number(body?.montoPremio)) &&
        Number(body.montoPremio) >= 0 &&

        typeof body?.fechaInicio === 'string' &&
        body.fechaInicio.trim() !== '' &&

        typeof body?.fechaFin === 'string' &&
        body.fechaFin.trim() !== ''
    );
}

function parseFormatoSets(value: any): FormatoSets | null {
    const formato = Number(value);
    return formato === 3 || formato === 5 ? formato : null;
}

const ESTADOS_TORNEO: EstadoTorneo[] = [
    'inscripcion_abierta',
    'en_curso',
    'finalizado'
];

// --- NUEVO - COSAS PARA LA PAGINACION ---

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
    const limit = query.limit === undefined ? DEFAULT_LIMIT : parseQueryInt(query.limit);

    const offset = query.offset === undefined ? 0 : parseQueryInt(query.offset);

    if (limit === null || limit < 1 || offset === null) {
        return null;
    }

    return {
        limit: Math.min(limit, MAX_LIMIT),
        offset
    };
}

export const getAll = async (req: Request, res: Response) => {
    const pagination = getPagination(req.query);

    if (!pagination) {
        res.status(400).json({ error: 'Parámetros de paginación inválidos' });
        return;
    }

    const resultado = await torneoModel.findAll(
        pagination.limit,
        pagination.offset
    );

    res.json(resultado);
};

export const getById = async (req: Request<IdParams>, res: Response) => {
    const id = parseId(req.params.id);

    if (!id) {
        res.status(400).json({
            error: 'ID inválido'
        });
        return;
    }

    const torneo = await torneoModel.findById(id);

    if (!torneo) {
        res.status(404).json({
            error: 'Torneo no encontrado'
        });
        return;
    }

    res.json(torneo);
};

async function ejecutarFiltro(req: RequestConPersona, res: Response, idCreador?: number): Promise<void> {
    const pagination = getPagination(req.query);

    if (!pagination) {
        res.status(400).json({error: 'Parámetros de paginación inválidos'});
        return;
    }

    const nombre = typeof req.query.nombre === 'string' ? req.query.nombre : undefined;

    const categoria = typeof req.query.categoria === 'string' ? req.query.categoria : undefined;

    const sede = typeof req.query.sede === 'string' ? req.query.sede : undefined;

    const estadoQuery = req.query.estado;

    if ( estadoQuery !== undefined && estadoQuery !== '' && ( typeof estadoQuery !== 'string' || !ESTADOS_TORNEO.includes(estadoQuery as EstadoTorneo) )) {
        res.status(400).json({ error: 'Estado de torneo inválido' });
        return;
    }

    const estado = typeof estadoQuery === 'string' && estadoQuery !== '' ? estadoQuery as EstadoTorneo : undefined;

    const resultado = await torneoModel.filter(nombre, categoria, sede, pagination.limit, pagination.offset, idCreador, estado);

    res.json(resultado);
}

export const filter = async (req: Request, res: Response) => {
    await ejecutarFiltro(req, res);
};

export const filterMine = async (req: RequestConPersona, res: Response) => {
    if (!req.persona) {
        res.status(401).json({ error: 'No autenticado' });
        return;
    }

    await ejecutarFiltro(req, res, req.persona.id);
};

export const getLocations = async (_req: Request, res: Response) => {
    res.json(await torneoModel.getLocations());
};


export const create = async (req: RequestConPersona, res: Response) => {
    const formatoSets = parseFormatoSets(req.body?.formato_sets);

    if (!isTorneoInput(req.body) || formatoSets === null) {
        res.status(400).json({ error: 'Datos inválidos: revisá los datos del torneo y elegí un formato de 3 o 5 sets' });
        return;
    }

    if (!req.persona) {
        res.status(401).json({ error: 'Usuario no autenticado' });
        return;
    }

    let nombreArchivo: string | null = null;

    if (req.file) {
        let imagenProcesada: Buffer;

        try {
            imagenProcesada = await sharp(req.file.buffer)
                .resize(800, 800, { fit: 'cover' })
                .webp({ quality: 85 })
                .toBuffer();
        } catch {
            res.status(400).json({
                error: 'El archivo no contiene una imagen válida'
            });
            return;
        }

        nombreArchivo = `${randomUUID()}.webp`;
        const rutaImagen = path.join(carpetaUploads, nombreArchivo);

        await writeFile(rutaImagen, imagenProcesada);
    }

    try {
        const datos: TorneoCreateInput = {
            ...req.body,
            jugadores: Number(req.body.jugadores),
            formato_sets: formatoSets,
            id_creador: req.persona.id,
            foto_torneo: nombreArchivo
        };

        const nuevo = await torneoModel.create(datos);

        res.status(201).json(nuevo);

    } catch (error) {
        if (nombreArchivo) {
            const rutaImagen = path.join(carpetaUploads, nombreArchivo);
            await unlink(rutaImagen).catch(() => { });
        }

        throw error;
    }
};

export const generarSorteo = async (req: Request<IdParams>, res: Response) => {
    const id = parseId(req.params.id);

    if (!id) {
        res.status(400).json({ error: 'ID inválido' });
        return;
    }

    const resultado = await torneoModel.generarSorteo(id);

    if (resultado.estado === 'TORNEO_NO_ENCONTRADO') {
        res.status(404).json({ error: 'Torneo no encontrado' });
        return;
    }

    if (resultado.estado === 'SORTEO_YA_GENERADO') {
        res.status(409).json({ error: 'El sorteo de este torneo ya fue generado' });
        return;
    }

    if (resultado.estado === 'INSCRIPTOS_INSUFICIENTES') {
        res.status(409).json({
            error: 'Todavía faltan inscriptos para completar el torneo',
            inscriptos: resultado.inscriptos,
            capacidad: resultado.capacidad
        });
        return;
    }

    res.status(201).json({
        mensaje: 'Sorteo generado',
        partidos: resultado.partidos
    });
};

export const update = async (req: Request<IdParams>, res: Response) => {
    const id = parseId(req.params.id);

    if (!id) {
        res.status(400).json({error: 'ID inválido'});
        return;
    }

    if (!isTorneoInput(req.body)) {
        res.status(400).json({error: 'Datos inválidos',body: req.body});
        return;
    }

    const datos = {
        ...req.body,
        jugadores: Number(req.body.jugadores)
    };

    const resultado = await torneoModel.update(id, datos);

    if (resultado === 'TORNEO_NO_ENCONTRADO') {
        res.status(404).json({ error: 'Torneo no encontrado' });
        return;
    }

    if (resultado === 'CAPACIDAD_BLOQUEADA') {
        res.status(409).json({
            error: 'No se puede cambiar el cupo porque el torneo ya tiene inscriptos'
        });
        return;
    }

    if (resultado === 'CATEGORIA_BLOQUEADA') {
        res.status(409).json({
            error: 'No se puede cambiar la categoría si el torneo ya tiene inscriptos o está en curso'
        });
        return;
    }

    res.json({
        id_torneo: id,
        ...datos
    });
};

export const remove = async (req: Request<IdParams>, res: Response) => {
    const id = parseId(req.params.id);

    if (!id) {
        res.status(400).json({
            error: 'ID inválido'
        });
        return;
    }

    const ok = await torneoModel.remove(id);

    if (!ok) {
        res.status(404).json({
            error: 'Torneo no encontrado'
        });
        return;
    }

    res.status(204).send();
};

export const getPlayers = async (req: Request<IdParams>, res: Response) => {
    const id = parseId(req.params.id);

    if (!id) {
        res.status(400).json({
            error: 'ID inválido'
        });
        return;
    }

    const players = await torneoModel.findPlayersByTournament(id);

    res.json(players);
};

export const getMatches = async (req: Request<IdParams>, res: Response) => {
    const id = parseId(req.params.id);

    if (!id) {
        res.status(400).json({
            error: 'ID inválido'
        });

        return;
    }

    const matches = await torneoModel.findMatchesByTournament(id);

    res.json(matches);
};

export const getMine = async (req: RequestConPersona, res: Response) => {
    if (!req.persona) {
        res.status(401).json({ error: 'No autenticado' });
        return;
    }

    const pagination = getPagination(req.query);

    if (!pagination) {
        res.status(400).json({ error: 'Parámetros de paginación inválidos' });
        return;
    }

    const resultado = await torneoModel.findByCreator(
        req.persona.id,
        pagination.limit,
        pagination.offset
    );

    res.json(resultado);
};

export const updateFoto = async (req: Request<IdParams>, res: Response) => {
    const id = parseId(req.params.id);

    if (!id) {
        res.status(400).json({ error: 'ID inválido' });
        return;
    }

    if (!req.file) {
        res.status(400).json({ error: 'No se recibió ninguna imagen' });
        return;
    }

    const torneo = await torneoModel.findById(id);

    if (!torneo) {
        res.status(404).json({ error: 'Torneo no encontrado' });
        return;
    }

    let imagenProcesada: Buffer;

    try {
        imagenProcesada = await sharp(req.file.buffer)
            .resize(800, 800, { fit: 'cover' })
            .webp({ quality: 85 })
            .toBuffer();

    } catch {
        res.status(400).json({ error: 'El archivo no contiene una imagen válida' });
        return;
    }

    const nombreArchivo = `${randomUUID()}.webp`;
    const rutaImagen = path.join(carpetaUploads, nombreArchivo);

    await writeFile(rutaImagen, imagenProcesada);

    try {
        const actualizado = await torneoModel.updateFoto(id, nombreArchivo);

        if (!actualizado) {
            await unlink(rutaImagen);
            res.status(404).json({ error: 'Torneo no encontrado' });
            return;
        }
    } catch (error) {
        await unlink(rutaImagen).catch(() => { });
        throw error;
    }

    if (torneo.foto_torneo) {
        const rutaAnterior = path.join(carpetaUploads, path.basename(torneo.foto_torneo));

        await unlink(rutaAnterior).catch(error => { console.error('No se pudo eliminar la foto anterior:', error); });
    }

    res.json({
        mensaje: 'Foto del torneo actualizada correctamente',
        foto_torneo: nombreArchivo
    });
};

export const removeFoto = async (req: Request<IdParams>, res: Response) => {
    const id = parseId(req.params.id);

    if (!id) {
        res.status(400).json({ error: 'ID inválido' });
        return;
    }

    const torneo = await torneoModel.findById(id);

    if (!torneo) {
        res.status(404).json({ error: 'Torneo no encontrado' });
        return;
    }

    const actualizado = await torneoModel.removeFoto(id);

    if (!actualizado) {
        res.status(404).json({ error: 'Torneo no encontrado' });
        return;
    }

    // Eliminar el archivo físico después de actualizar la base de datos.
    if (torneo.foto_torneo) {
        const rutaFoto = path.join(
            carpetaUploads,
            path.basename(torneo.foto_torneo)
        );

        await unlink(rutaFoto).catch(error => {
            console.error('No se pudo eliminar la foto del torneo:', error);
        });
    }

    res.json({
        mensaje: 'Foto del torneo eliminada correctamente',
        foto_torneo: null
    });
};