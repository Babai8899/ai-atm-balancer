import dotenv from 'dotenv';

dotenv.config();

export const config = {
  port: Number(process.env.PORT || 5000),
  mongoUri: process.env.MONGO_URI || '',
  mongoRequired: process.env.MONGO_REQUIRED === 'true',
  aiServiceUrl: process.env.AI_SERVICE_URL || 'http://localhost:8000',
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  defaultAtmId: process.env.DEFAULT_ATM_ID || 'ATM-001'
};
