// Configuración de Express (sin arrancar el servidor).
import express from 'express';
import cors from 'cors';
import { env } from './config/env.js';
import apiRoutes from './routes/index.js';
import { errorHandler, notFound } from './middleware/errorHandler.js';

const app = express();

app.disable('x-powered-by');
// Detrás de un proxy (Render, Nginx...) se necesita para que req.ip sea la IP
// real del cliente; si no, el rate limiting trataría a todos como una sola IP.
if (env.trustProxy !== false) app.set('trust proxy', env.trustProxy);
app.use(cors({ origin: env.clientUrls }));
app.use(express.json({ limit: '20kb' }));

app.get('/', (_req, res) => res.json({ name: 'SmartExpense API', docs: '/api/health' }));
app.use('/api', apiRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
