import express from 'express';

import { config } from '../config.js';
import { httpError } from '../middleware/errorHandler.js';
import { normalizeCounts, todayKey } from '../services/cash.js';
import { getInventory, upsertInventory } from '../services/repositories.js';

const router = express.Router();

router.post('/start-day', async (req, res, next) => {
  try {
    const atmId = req.body.atmId || config.defaultAtmId;
    const businessDate = req.body.date || todayKey();
    const openingCounts = normalizeCounts(req.body.openingCounts || req.body);

    if (openingCounts.notes_100 + openingCounts.notes_200 + openingCounts.notes_500 === 0) {
      throw httpError(400, 'At least one note count is required.');
    }

    const inventory = await upsertInventory({
      atmId,
      businessDate,
      openingCounts,
      currentCounts: openingCounts,
      refillEvents: []
    });

    res.status(201).json({ inventory });
  } catch (error) {
    next(error);
  }
});

router.get('/inventory', async (req, res, next) => {
  try {
    const atmId = req.query.atmId || config.defaultAtmId;
    const businessDate = req.query.date || todayKey();
    const inventory = await getInventory(atmId, businessDate);

    if (!inventory) {
      throw httpError(404, 'Inventory has not been started for this ATM and date.');
    }

    res.json({ inventory });
  } catch (error) {
    next(error);
  }
});

export default router;
