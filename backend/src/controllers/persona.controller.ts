import type { Request, Response } from "express";
import { personaModel, type PersonaInput, type PerfilPersonaInput } from "../models/persona.model";

import { randomUUID } from "node:crypto";
import path from "node:path";
import { writeFile, unlink } from "node:fs/promises";
import sharp from "sharp";

const carpetaUploads = path.join(process.cwd(), "uploads");

type IdParams = { id: string };
type RequestConPersona = Request & {
    persona?: { id: number; rol: string; tienePermisosDeOrganizador?: boolean };
};

function parseId(value: string): number | null {
    const id = Number(value);
    return Number.isInteger(id) && id > 0 ? id : null;
}

function isFechaValida(fecha: string): boolean {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) return false;
    const [year, month, day] = fecha.split('-').map(Number);
    const date = new Date(Date.UTC(year, month - 1, day));
    const fechaNormalizada = date.toISOString().slice(0, 10);
    const hoy = new Date().toISOString().slice(0, 10);
    return fechaNormalizada === fecha && fecha <= hoy;
}

function isPerfilPersonaInput(body: any): body is PerfilPersonaInput {
    return typeof body?.nombre === 'string' && body.nombre.trim().length > 0 &&
        typeof body?.apellido === 'string' && body.apellido.trim().length > 0 &&
        typeof body?.fecha_nacimiento === 'string' && isFechaValida(body.fecha_nacimiento);
}

export const getMiPerfil = async (req: RequestConPersona, res: Response) => {
    if (!req.persona) {
        res.status(401).json({ error: 'Usuario no autenticado' });
        return;
    }

    const perfil = await personaModel.findPerfilById(req.persona.id);
    if (!perfil) {
        res.status(404).json({ error: 'Perfil no encontrado' });
        return;
    }

    res.json(perfil);
};

export const updateMiPerfil = async (req: RequestConPersona, res: Response) => {
    if (!req.persona) {
        res.status(401).json({ error: 'Usuario no autenticado' });
        return;
    }

    if (!isPerfilPersonaInput(req.body)) {
        res.status(400).json({ error: 'Ingresá nombre, apellido y una fecha de nacimiento válida' });
        return;
    }

    const datos: PerfilPersonaInput = {
        nombre: req.body.nombre.trim(),
        apellido: req.body.apellido.trim(),
        fecha_nacimiento: req.body.fecha_nacimiento
    };

    const actualizado = await personaModel.updatePerfil(req.persona.id, datos);
    if (!actualizado) {
        res.status(404).json({ error: 'Perfil no encontrado' });
        return;
    }

    const perfil = await personaModel.findPerfilById(req.persona.id);
    res.json(perfil);
};

export const updateMiFoto = async (req: RequestConPersona, res: Response) => {
    if (!req.persona) {
        res.status(401).json({ error: 'Usuario no autenticado' });
        return;
    }

    if (!req.file) {
        res.status(400).json({ error: 'No se recibió ninguna imagen' });
        return;
    }

    const perfil = await personaModel.findPerfilById(req.persona.id);

    if (!perfil) {
        res.status(404).json({ error: 'Perfil no encontrado' });
        return;
    }

    let imagenProcesada: Buffer;

    try {
        imagenProcesada = await sharp(req.file.buffer)
            .resize(400, 400, { fit: 'cover' })
            .webp({ quality: 80 })
            .toBuffer();
    } catch {
        res.status(400).json({ error: 'El archivo no contiene una imagen válida' });
        return;
    }

    const nombreArchivo = `${randomUUID()}.webp`;
    const rutaImagen = path.join(carpetaUploads, nombreArchivo);

    await writeFile(rutaImagen, imagenProcesada);

    try {
        const actualizado = await personaModel.updateFotoPerfil(req.persona.id, nombreArchivo);

        if (!actualizado) {
            await unlink(rutaImagen);
            res.status(404).json({ error: 'Perfil no encontrado' });
            return;
        }

    } catch (error) {
        await unlink(rutaImagen).catch(() => { });
        throw error;
    }

    if (perfil.foto_perfil) {
        const rutaAnterior = path.join(carpetaUploads, path.basename(perfil.foto_perfil));

        await unlink(rutaAnterior).catch(error => { console.error('No se pudo eliminar la foto anterior:', error); });
    }

    res.json({ mensaje: 'Foto de perfil actualizada correctamente', foto_perfil: nombreArchivo });
};

export const removeMiFoto = async (req: RequestConPersona, res: Response) => {
    if (!req.persona) {
        res.status(401).json({ error: 'Usuario no autenticado' });
        return;
    }

    const perfil = await personaModel.findPerfilById(req.persona.id);

    if (!perfil) {
        res.status(404).json({ error: 'Perfil no encontrado' });
        return;
    }

    const actualizado = await personaModel.removeFotoPerfil(req.persona.id);

    if (!actualizado) {
        res.status(404).json({ error: 'Perfil no encontrado' });
        return;
    }

    // El archivo se elimina después de actualizar la base de datos.
    if (perfil.foto_perfil) {
        const rutaFoto = path.join(
            carpetaUploads,
            path.basename(perfil.foto_perfil)
        );

        await unlink(rutaFoto).catch(error => {
            console.error('No se pudo eliminar la foto de perfil:', error);
        });
    }

    res.json({
        mensaje: 'Foto de perfil eliminada correctamente',
        foto_perfil: null
    });
};

function isPersonaInput(body: any): body is PersonaInput {
    return (
        typeof body?.nombre === 'string' && body.nombre.trim() !== '' &&
        typeof body?.apellido === 'string' && body.apellido.trim() !== '' &&
        typeof body?.contrasena === 'string' && body.contrasena.trim() !== '' &&
        typeof body?.fecha_nacimiento === 'string' && body.fecha_nacimiento.trim() !== '' &&
        typeof body?.estaJugandoUnTorneo === 'boolean' &&
        Number.isInteger(body?.torneosGanados) && Number(body.torneosGanados) >= 0
    );
}

export const getAll = async (_req: Request, res: Response) => {
    res.json(await personaModel.findAll());
};

export const getById = async (req: Request<IdParams>, res: Response) => {
    const id = parseId(req.params.id);
    if (!id) {
        res.status(400).json({ error: 'ID inválido' });
        return;
    }

    const persona = await personaModel.findById(id);
    if (!persona) {
        res.status(404).json({ error: 'Persona no encontrada' });
        return;
    }

    res.json(persona);
};

export const create = async (req: Request, res: Response) => {
    if (!isPersonaInput(req.body)) {
        res.status(400).json({
            error: 'Datos inválidos: nombre, apellido, contraseña, fecha de nacimiento, estado de torneo y torneos ganados son obligatorios'
        });
        return;
    }

    const nuevo = await personaModel.create(req.body);
    res.status(201).json(nuevo);
};

export const update = async (req: Request<IdParams>, res: Response) => {
    const id = parseId(req.params.id);
    if (!id) {
        res.status(400).json({ error: 'ID inválido' });
        return;
    }

    if (!isPersonaInput(req.body)) {
        res.status(400).json({ error: 'Datos inválidos' });
        return;
    }

    const ok = await personaModel.update(id, req.body);
    if (!ok) {
        res.status(404).json({ error: 'Persona no encontrada' });
        return;
    }

    res.json({
        id, ...req.body
    });
};

export const remove = async (req: Request<IdParams>, res: Response) => {
    const id = parseId(req.params.id);
    if (!id) {
        res.status(400).json({ error: 'ID inválido' });
        return;
    }

    const ok = await personaModel.remove(id);
    if (!ok) {
        res.status(404).json({ error: 'Persona no encontrada' });
        return;
    }

    res.status(204).send();
};
