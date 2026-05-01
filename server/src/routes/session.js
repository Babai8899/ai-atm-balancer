import express from 'express';

import { config } from '../config.js';
import { isMongoConnected } from '../db.js';

const router = express.Router();

router.get('/', (_req, res) => {
  res.json({
    user: {
      name: 'ATM Operations Demo',
      role: 'operator'
    },
    atmId: config.defaultAtmId,
    persistence: isMongoConnected() ? 'mongodb' : 'memory'
  });
});

export default router;
