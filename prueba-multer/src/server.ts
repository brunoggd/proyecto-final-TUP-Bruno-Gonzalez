
import express = require("express");
import multer = require("multer");
import sharp = require("sharp");
import { writeFile, unlink } from "fs/promises";
// - writeFile: crea o reemplaza un archivo.
// - unlink: elimina un archivo del sistema.
import { randomUUID } from "crypto";
import path from "path";
import { db } from "./db";

const carpetaUploads = path.resolve("uploads");
// path.resolve(): Transforma la ruta relativa uploads en una ruta absoluta.

const app = express();
app.use("/uploads", express.static("uploads"));
// Esto establece que los archivos de la carpeta uploads estarán disponibles mediante la ruta /uploads
const PORT = 3000;

// Configuración de Multer
const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: 5 * 1024 * 1024
    },
    // Esto establece un límite de 5 MB por archivo.
    // La expresión 1024 * 1024 representa un megabyte en bytes.
    fileFilter: (req, file, cb) => {
        const tiposPermitidos = [
            "image/jpeg",
            "image/png",
            "image/webp"
        ];

        if (tiposPermitidos.includes(file.mimetype)) {
            cb(null, true);
        } else {
            cb(null, false);
        }
    }
    // - fileFilter: función que Multer ejecuta cuando recibe un archivo.
    // - req: representa la solicitud HTTP.
    // - file: contiene los datos descriptivos del archivo recibido.
    // - cb: es una función de devolución de llamada que le indica a Multer qué hacer.
});
// Esta es una de las partes más importantes.
// Estamos creando una instancia de Multer y configurando dónde se almacenarán temporalmente los archivos recibidos.
// En este caso utilizamos memoryStorage().
// ¿Qué significa?
// Que cuando Multer recibe una imagen, la conserva en la memoria del servidor, en lugar de escribirla directamente en el disco.
// El archivo queda disponible mediante req.file, y su contenido binario se encuentra en req.file.buffer.

const manejarErrorMulter = (
    err: any,
    req: express.Request,
    res: express.Response,
    next: express.NextFunction
) => {
    if (err instanceof multer.MulterError) {
        if (err.code === "LIMIT_FILE_SIZE") {
            return res.status(400).json({
                mensaje: "La imagen no puede superar los 5 MB"
            });
        }
    }

    next(err);
};
// 1. Recibimos el error que se produjo durante el procesamiento de la solicitud.
// 2. Comprobamos si pertenece a Multer.
// 3. Si el código es LIMIT_FILE_SIZE, devolvemos un mensaje comprensible.
// 4. Si es otro error, lo pasamos al siguiente middleware mediante next(err).

app.get("/api/usuarios", async (req, res) => {
    try {
        const [usuarios] = await db.query("SELECT * FROM usuarios");

        res.status(200).json(usuarios);

    } catch (error) {
        console.error(error);

        res.status(500).json({ mensaje: "Error al consultar los usuarios" });
    }
});

// Ruta para recibir una imagen
app.post("/api/usuarios/:id/imagen", upload.single("imagen"), async (req, res) => {
    const idUsuario = Number(req.params.id);

    if (!Number.isInteger(idUsuario) || idUsuario <= 0) {
        return res.status(400).json({ mensaje: "El identificador del usuario no es válido" });
    }

    let imagenAnterior: string | null = null;

    try {
        const [filas] = await db.execute("SELECT foto_perfil FROM usuarios WHERE id = ?", [idUsuario]);

        const usuario = (filas as { foto_perfil: string | null }[])[0];

        if (!usuario) {
            return res.status(404).json({ mensaje: "No se encontró el usuario" });
        }

        imagenAnterior = usuario.foto_perfil;

    } catch (error) {
        console.error("Error al consultar el usuario:", error);

        return res.status(500).json({ mensaje: "No se pudo consultar el usuario" });
    }

    console.log("Imagen anterior:", imagenAnterior);

    if (!req.file) { return res.status(400).json({ mensaje: "No se recibió ninguna imagen" }); }

    let imagenRedimensionada: Buffer;

    try {
        imagenRedimensionada = await sharp(req.file.buffer)
            .resize(400, 400, {
                fit: "cover"
            })
            .webp({
                quality: 80
            })
            .toBuffer();
        // - sharp(req.file.buffer): carga la imagen original.
        // - .resize(400, 400): establece las dimensiones deseadas.
        // - fit: "cover": adapta la imagen para cubrir completamente el espacio de 400 × 400, recortando lo necesario.
        // - .toBuffer(): genera la imagen procesada y devuelve su contenido binario en un nuevo Buffer.

        // - .webp() indica que queremos convertir la imagen al formato WebP.
        // - quality: 80 establece el nivel de calidad de la compresión, en una escala de 0 a 100.
        // - .toBuffer() genera el resultado final en memoria.

    } catch (error) {
        return res.status(400).json({ mensaje: "El archivo no contiene una imagen válida" });
    }

    console.log("Tamaño de imagen procesada:", imagenRedimensionada.length);

    let metadataProcesada;

    try {
        metadataProcesada = await sharp(imagenRedimensionada).metadata();

    } catch (error) {
        console.error("Error al obtener los metadatos:", error);

        return res.status(500).json({ mensaje: "No se pudo analizar la imagen procesada" });
    }

    const nombreArchivo = `${randomUUID()}.webp`;

    try {
        await writeFile(path.join(carpetaUploads, nombreArchivo), imagenRedimensionada);
        // - nombreArchivo: define cómo se llamará el archivo.
        // - writeFile: guarda el contenido en el disco.
        // - imagenRedimensionada: contiene nuestra imagen final en WebP.

        // path.join(): Combina correctamente la carpeta y el nombre del archivo, respetando las reglas de rutas del sistema operativo.

    } catch (error) {
        console.error("Error al guardar la imagen:", error);

        return res.status(500).json({
            mensaje: "No se pudo guardar la imagen"
        });
    }

    try {
        await db.execute("UPDATE usuarios SET foto_perfil = ? WHERE id = ?", [nombreArchivo, idUsuario]);

    } catch (error) {
        console.error("Error al actualizar la base de datos:", error);

        try {
            await unlink(path.join(carpetaUploads, nombreArchivo));

        } catch (errorLimpieza) {
            console.error("No se pudo eliminar la imagen nueva:", errorLimpieza);
        }

        return res.status(500).json({ mensaje: "No se pudo actualizar la imagen del usuario" });
    }

    if (imagenAnterior) {
        try {
            await unlink(path.join(carpetaUploads, path.basename(imagenAnterior)));

            console.log("Imagen anterior eliminada:", imagenAnterior);

        } catch (error) {
            console.error("La nueva imagen se guardó correctamente, pero no se pudo eliminar la anterior:", error);
        }
    }

    console.log("Formato procesado:", metadataProcesada.format);

    console.log("Ancho procesado:", metadataProcesada.width);
    console.log("Alto procesado:", metadataProcesada.height);
    // Esto analiza el nuevo buffer, no la imagen original.

    // - sharp(req.file.buffer): le entregamos a Sharp los bytes de la imagen recibida.
    // - .metadata(): solicita información real sobre su contenido.
    // - await: espera a que Sharp termine de analizarla.
    // - try/catch: permite manejar los errores si Sharp no puede interpretar el archivo.
    // A diferencia de file.mimetype, que es un dato informado por quien envía el archivo, Sharp intenta interpretar el contenido binario.

    console.log("Tamaño del buffer:", req.file.buffer.length);
    // Como usamos memoryStorage(), Multer almacena temporalmente el contenido binario de la imagen en un Buffer.

    res.status(200).json({
        mensaje: "Imagen recibida correctamente",
        archivo: {
            nombre: nombreArchivo,
            tipo: "image/webp",
            tamaño: imagenRedimensionada.length,
            ancho: metadataProcesada.width,
            alto: metadataProcesada.height
        }
    });

    // - Multer: controla la recepción del archivo, su tamaño y los tipos MIME declarados.
    // - Sharp: analiza el contenido real y permite procesar la imagen.
}
);
// Express permite colocar varios elementos en una ruta. En nuestro caso tenemos:
// 1. La ruta HTTP: /api/imagenes.
// 2. El middleware de Multer: upload.single("imagen").
// 3. La función que atiende la solicitud.
// ¿Qué hace single("imagen")?
// Le indica a Multer que esperamos recibir un único archivo, cuyo campo dentro del formulario se llame imagen.
// Ese nombre es importante: cuando construyamos el formulario desde Angular, tendremos que utilizar exactamente el mismo.

// Una vez que Multer procesa el archivo, podemos acceder a sus propiedades desde req.file.
// Por ejemplo:
// Propiedad	    Información
// originalname	    Nombre original del archivo.
// mimetype	        Tipo MIME declarado para el archivo.
// size	            Tamaño en bytes.
// buffer	        Contenido binario de la imagen.
// Una aclaración: el mimetype nos informa el tipo declarado durante el envío, pero todavía no garantiza que el contenido sea realmente una imagen válida.

app.delete("/api/imagenes/:nombre", async (req, res) => {
    const nombreArchivo = path.basename(req.params.nombre);
    // path.basename(): Extrae únicamente el nombre del archivo, descartando cualquier ruta que pueda venir antes.

    try {
        await unlink(path.join(carpetaUploads, nombreArchivo));
        // Elimina ese archivo de la carpeta.

        // path.join(): Combina correctamente la carpeta y el nombre del archivo, respetando las reglas de rutas del sistema operativo.

        res.status(200).json({ mensaje: "Imagen eliminada correctamente" });

    } catch (error) {
        res.status(404).json({ mensaje: "No se pudo encontrar la imagen" });
    }
});

app.use(manejarErrorMulter);

// Iniciar servidor
app.listen(PORT, () => {
    console.log(`Servidor ejecutándose en http://localhost:${PORT}`);
});
