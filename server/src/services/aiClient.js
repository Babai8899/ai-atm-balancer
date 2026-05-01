import axios from 'axios';

import { config } from '../config.js';
import { recommendCash } from './cash.js';

const ai = axios.create({
  baseURL: config.aiServiceUrl,
  timeout: 2500
});

export async function trainAiModel(transactions) {
  try {
    const response = await ai.post('/ai/train', { transactions });
    return { ok: true, data: response.data };
  } catch (error) {
    return {
      ok: false,
      error: error.response?.data?.message || error.message
    };
  }
}

export async function requestRecommendation({ amount, inventory, atmId, timestamp }) {
  try {
    const response = await ai.post('/ai/recommend', {
      amount,
      atmId,
      timestamp,
      inventory
    });

    return {
      ...response.data,
      aiStatus: 'ai'
    };
  } catch (error) {
    const fallback = recommendCash({ amount, inventory, forecastDemand: {} });

    if (!fallback) {
      return null;
    }

    return {
      notes_100: fallback.notes.notes_100,
      notes_200: fallback.notes.notes_200,
      notes_500: fallback.notes.notes_500,
      remainingInventory: fallback.remaining,
      riskScore: fallback.riskScore,
      forecastSnapshot: {
        model_type: 'server-fallback',
        reason: error.response?.data?.message || error.message
      },
      explanation: 'Python AI service was unavailable, so the Express fallback optimizer was used.',
      aiStatus: 'fallback'
    };
  }
}
