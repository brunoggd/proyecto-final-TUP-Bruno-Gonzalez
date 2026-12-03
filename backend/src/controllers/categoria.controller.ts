import type { Request, Response } from "express";
import { categoriaModel, type CategoriaInput } from "../models/categoria.model";

type IdParams = { id: string };

function parseId(value: string): number | null {
    const id = Number(value);
    return Number.isInteger(id) && id > 0 ? id : null;
}

function esEnteroNoNegativo(value: any): boolean {
    return value !== null &&
        value !== '' &&
        Number.isInteger(Number(value)) &&
        Number(value) >= 0;
}

function isCategoriaInput(body: any): body is CategoriaInput {
    const maximoValido =
        body?.puntos_maximos === null ||
        esEnteroNoNegativo(body?.puntos_maximos);

    const maximoMayorOIgualAlMinimo =
        body?.puntos_maximos === null ||
        Number(body?.puntos_maximos) >= Number(body?.puntos_minimos);

    return (
        typeof body?.nombre === 'string' &&
        body.nombre.trim() !== '' &&
        body.nombre.trim().length <= 25 &&

        esEnteroNoNegativo(body?.puntos_minimos) &&
        maximoValido &&
        maximoMayorOIgualAlMinimo &&

        esEnteroNoNegativo(body?.puntos_por_victoria) &&
        esEnteroNoNegativo(body?.bono_semifinalista) &&
        esEnteroNoNegativo(body?.bono_finalista) &&
        esEnteroNoNegativo(body?.bono_campeon)
    );
}

function normalizarCategoria(body: any): CategoriaInput {
    return {
        nombre: body.nombre.trim(),
        puntos_minimos: Number(body.puntos_minimos),
        puntos_maximos: body.puntos_maximos === null
            ? null
            : Number(body.puntos_maximos),
        puntos_por_victoria: Number(body.puntos_por_victoria),
        bono_semifinalista: Number(body.bono_semifinalista),
        bono_finalista: Number(body.bono_finalista),
        bono_campeon: Number(body.bono_campeon)
    };
}

export const getAll = async (_req: Request, res: Response) => {
    res.json(await categoriaModel.findAll());
};

export const getNames = async (_req: Request, res: Response) => {
    res.json(await categoriaModel.getNames());
}

export const getById = async (req: Request<IdParams>, res: Response) => {
    const id = parseId(req.params.id);

    if (!id) {
        res.status(400).json({ error: 'ID inválido' });
        return;
    }

    const categoria = await categoriaModel.findById(id);

    if (!categoria) {
        res.status(404).json({ error: 'Categoría no encontrada' });
        return;
    }

    res.json(categoria);
};

export const create = async (req: Request, res: Response) => {
    if (!isCategoriaInput(req.body)) {
        res.status(400).json({
            error: 'Datos inválidos: revisá el nombre y los valores de puntos de la categoría'
        });
        return;
    }

    try {
        const datos = normalizarCategoria(req.body);
        const categoria = await categoriaModel.create(datos);
        res.status(201).json(categoria);

    } catch (error) {
        const codigo = (error as { code?: string }).code;

        if (codigo === 'ER_DUP_ENTRY') {
            res.status(409).json({
                error: 'Ya existe una categoría con ese nombre.'
            });
            return;
        }

        console.error('Error al crear categoría:', error);
        
        res.status(500).json({
            error: 'No se pudo crear la categoría. Intentá nuevamente.'
        });
    }
};

export const update = async (req: Request<IdParams>, res: Response) => {
    const id = parseId(req.params.id);

    if (!id) {
        res.status(400).json({ error: 'ID inválido' });
        return;
    }

    if (!isCategoriaInput(req.body)) {
        res.status(400).json({
            error: 'Datos inválidos: revisá el nombre y los valores de puntos de la categoría'
        });
        return;
    }

    const datos = normalizarCategoria(req.body);
    let ok: boolean;

    try {
        ok = await categoriaModel.update(id, datos);
    } catch (error) {
        if (error instanceof Error && error.message === 'CATEGORIA_EN_USO') {
            res.status(409).json({
                error: 'No se puede modificar la categoría mientras tenga torneos con inscripciones abiertas o en curso'
            });
            return;
        }
        throw error;
    }

    if (!ok) {
        res.status(404).json({ error: 'Categoría no encontrada' });
        return;
    }

    res.json({
        id_categoria: id,
        ...datos
    });
};

export const remove = async (req: Request<IdParams>, res: Response) => {
    const id = parseId(req.params.id);

    if (!id) {
        res.status(400).json({ error: 'ID inválido' });
        return;
    }

    const ok = await categoriaModel.remove(id);

    if (!ok) {
        res.status(404).json({ error: 'Categoría no encontrada' });
        return;
    }

    res.status(204).send();
};
