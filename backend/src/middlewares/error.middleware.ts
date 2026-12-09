import type { Request, Response, NextFunction } from "express";

import multer from "multer";

export function notFound(req: Request, res: Response) {
    res.status(404).json({
        error: `Ruta no encontrada: ${req.method} ${req.originalUrl}`
    });
}

export function errorHandler(
    err: unknown, _req: Request, res: Response, _next: NextFunction
) {
    console.error(err);

    if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
            res.status(400).json({
                error: 'La imagen supera el tamaño máximo permitido de 5 MB'
            });
            return;
        }

        res.status(400).json({
            error: 'Error al recibir la imagen'
        });
        return;
    }

    res.status(500).json({
        error: 'Error interno del servidor'
    });
}