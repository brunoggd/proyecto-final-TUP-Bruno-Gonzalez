CREATE DATABASE IF NOT EXISTS gestorTorneosDeTenis;

USE gestorTorneosDeTenis;

CREATE TABLE personas (
    id_persona INT PRIMARY KEY AUTO_INCREMENT,
    nombre VARCHAR(30) NOT NULL,
    apellido VARCHAR(50) NOT NULL,
    contrasena VARCHAR(255) NOT NULL,
    email VARCHAR(100) NOT NULL,
    fecha_nacimiento DATE,
    estaJugandoUnTorneo BOOLEAN NOT NULL,
    torneosGanados SMALLINT NOT NULL,
    puntos INT UNSIGNED NOT NULL DEFAULT 0,
    
    foto_perfil VARCHAR(255) NULL
);

CREATE TABLE categorias (
    id_categoria INT PRIMARY KEY AUTO_INCREMENT,
    nombre VARCHAR(25) NOT NULL UNIQUE,
    puntos_minimos INT UNSIGNED NOT NULL DEFAULT 0,
    puntos_maximos INT UNSIGNED NULL DEFAULT NULL,
    puntos_por_victoria INT UNSIGNED NOT NULL DEFAULT 0,
    bono_semifinalista INT UNSIGNED NOT NULL DEFAULT 0,
    bono_finalista INT UNSIGNED NOT NULL DEFAULT 0,
    bono_campeon INT UNSIGNED NOT NULL DEFAULT 0
);

CREATE TABLE torneos (
    id_torneo INT PRIMARY KEY AUTO_INCREMENT,
    id_creador INT NOT NULL,
    id_categoria INT NOT NULL,
    nombre VARCHAR(50) NOT NULL,
    ubicacion VARCHAR(100) NOT NULL,
    jugadores SMALLINT NOT NULL,
    estado ENUM('inscripcion_abierta', 'en_curso', 'finalizado') NOT NULL DEFAULT 'inscripcion_abierta',
    montoPremio SMALLINT NOT NULL DEFAULT 0,
    fechaInicio DATE NOT NULL,
    fechaFin DATE NOT NULL,
    puntos_otorgados BOOLEAN NOT NULL DEFAULT FALSE,
    formato_sets TINYINT UNSIGNED NOT NULL DEFAULT 3,
    
    foto_torneo VARCHAR(255) NULL DEFAULT NULL,
    
    FOREIGN KEY(id_creador) REFERENCES personas(id_persona) ON DELETE CASCADE,
    FOREIGN KEY(id_categoria) REFERENCES categorias(id_categoria)
);

CREATE TABLE partidos (
    id_partido INT PRIMARY KEY AUTO_INCREMENT,
    id_torneo INT,
    ganador INT,
    fecha DATE NOT NULL,
    hora TIME NOT NULL,
    
    numero_ronda TINYINT UNSIGNED NOT NULL,
	numero_partido SMALLINT UNSIGNED NOT NULL,
    
    UNIQUE (id_torneo, numero_ronda, numero_partido),

    FOREIGN KEY(id_torneo) REFERENCES torneos(id_torneo) ON DELETE CASCADE,
    FOREIGN KEY(ganador) REFERENCES personas(id_persona) ON DELETE CASCADE
);

CREATE TABLE sets_partido (
    id_set INT PRIMARY KEY AUTO_INCREMENT,
    id_partido INT NOT NULL,

    numero_set TINYINT NOT NULL,

    games_jugador1 TINYINT NOT NULL,
    games_jugador2 TINYINT NOT NULL,

    FOREIGN KEY(id_partido) REFERENCES partidos(id_partido) ON DELETE CASCADE
);

CREATE TABLE roles (
    id_rol INT PRIMARY KEY AUTO_INCREMENT,
    nombre ENUM('jugador', 'organizador', 'espectador') DEFAULT 'jugador',
    id_persona INT,
    
    FOREIGN KEY(id_persona) REFERENCES personas(id_persona) ON DELETE CASCADE
);

CREATE TABLE inscripciones (
    id_inscripcion INT PRIMARY KEY AUTO_INCREMENT,
    id_persona INT,
    id_torneo INT,
    
    CONSTRAINT uq_inscripcion_persona_torneo UNIQUE (id_persona, id_torneo),
    FOREIGN KEY(id_persona) REFERENCES personas(id_persona) ON DELETE CASCADE,
    FOREIGN KEY(id_torneo) REFERENCES torneos(id_torneo) ON DELETE CASCADE
);

CREATE TABLE participaciones (
    id_participacion INT PRIMARY KEY AUTO_INCREMENT,
    id_partido INT,
    id_persona INT,
    
    FOREIGN KEY(id_partido) REFERENCES partidos(id_partido) ON DELETE CASCADE,
    FOREIGN KEY(id_persona) REFERENCES personas(id_persona) ON DELETE CASCADE
);