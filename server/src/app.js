import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';

import { config } from './config.js';
import { errorHandler } from './middleware/errorHandler.js';
import atmRoutes from './routes/atm.js';
import dataRoutes from './routes/data.js';
import sessionRoutes from './routes/session.js';
import withdrawalRoutes from './routes/withdrawals.js';

export const app = express();

app.use(helmet());
app.use(cors({ origin: config.clientOrigin, credentials: true }));
app.use(express.json({ limit: '2mb' }));
app.use(morgan('dev'));

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'atm-api' });
});

app.use('/api/session', sessionRoutes);
app.use('/api/data', dataRoutes);
app.use('/api/atm', atmRoutes);
app.use('/api/withdrawals', withdrawalRoutes);

app.use((_req, res) => {
  res.status(404).json({ message: 'Route not found' });
});

app.use(errorHandler);
