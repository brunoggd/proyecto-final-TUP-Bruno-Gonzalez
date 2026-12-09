import mysql from "mysql2/promise";

export const db = mysql.createPool({
    host: "localhost",
    user: "root",
    password: "root",
    database: "prueba_multer",
    waitForConnections: true,
    connectionLimit: 10
});