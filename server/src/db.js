import mongoose from 'mongoose';
import { config } from './config.js';

export async function connectDatabase() {
  if (!config.mongoUri) {
    console.warn('MONGO_URI is not set. Using in-memory demo store.');
    return false;
  }

  try {
    await mongoose.connect(config.mongoUri, {
      serverSelectionTimeoutMS: 2500
    });
    console.log('MongoDB connected.');
    return true;
  } catch (error) {
    if (config.mongoRequired) {
      throw error;
    }

    console.warn(`MongoDB unavailable. Using in-memory demo store. Reason: ${error.message}`);
    return false;
  }
}

export function isMongoConnected() {
  return mongoose.connection.readyState === 1;
}
