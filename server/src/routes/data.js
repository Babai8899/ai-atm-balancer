import express from 'express';
import multer from 'multer';

import { config } from '../config.js';
import { httpError } from '../middleware/errorHandler.js';
import { parseTransactionsCsv } from '../services/csvImport.js';
import { trainAiModel } from '../services/aiClient.js';
import { insertTransactions, listTransactions } from '../services/repositories.js';

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage() });

router.post('/upload', upload.single('file'), async (req, res, next) => {
  try {
    if (!req.file) {
      throw httpError(400, 'CSV file is required.');
    }

    const atmId = req.body.atmId || config.defaultAtmId;
    const transactions = parseTransactionsCsv(req.file.buffer, atmId);

    if (transactions.length === 0) {
      throw httpError(400, 'CSV did not contain any transactions.');
    }

    const saved = await insertTransactions(transactions);
    const allTransactions = await listTransactions(5000);
    const training = await trainAiModel(allTransactions);

    res.status(201).json({
      imported: saved.length,
      aiTraining: training,
      sample: saved.slice(0, 3)
    });
  } catch (error) {
    next(error);
  }
});

router.get('/transactions', async (req, res, next) => {
  try {
    const limit = Number.parseInt(req.query.limit || '50', 10);
    const transactions = await listTransactions(Math.min(limit, 500));
    res.json({ transactions });
  } catch (error) {
    next(error);
  }
});

export default router;
