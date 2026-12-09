import express from 'express';
import cors from 'cors';
import routes from './routes';
import { notFound, errorHandler } from './middlewares/error.middleware';
import path from "node:path";

const app = express();
app.use('/uploads', express.static(path.join(process.cwd(), 'uploads')));

app.use(express.json());

app.use(cors({
    origin: ['http://localhost:4200', 'http://localhost:8080'],
    allowedHeaders: ['Content-Type', 'Authorization']
}));

app.get('/health', (_req, res) => {
    res.json({status: 'ok'});
});

app.use('/api', routes);

app.use(notFound);
app.use(errorHandler);

export default app;