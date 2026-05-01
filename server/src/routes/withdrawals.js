import express from 'express';

import { config } from '../config.js';
import { httpError } from '../middleware/errorHandler.js';
import {
  cashValue,
  hasEnoughNotes,
  normalizeCounts,
  subtractCounts,
  todayKey
} from '../services/cash.js';
import { requestRecommendation } from '../services/aiClient.js';
import {
  createRecommendation,
  getInventory,
  getRecommendation,
  insertTransactions,
  saveInventory,
  saveRecommendation
} from '../services/repositories.js';

const router = express.Router();

function validateAmount(amount) {
  const parsed = Number.parseInt(amount, 10);

  if (!Number.isInteger(parsed) || parsed <= 0 || parsed % 100 !== 0) {
    throw httpError(400, 'Amount must be a positive multiple of 100.');
  }

  return parsed;
}

router.post('/recommend', async (req, res, next) => {
  try {
    const amount = validateAmount(req.body.amount);
    const atmId = req.body.atmId || config.defaultAtmId;
    const businessDate = req.body.date || todayKey();
    const timestamp = req.body.timestamp || new Date().toISOString();
    const inventory = await getInventory(atmId, businessDate);

    if (!inventory) {
      throw httpError(404, 'Start the ATM day before requesting withdrawals.');
    }

    if (cashValue(inventory.currentCounts) < amount) {
      throw httpError(409, 'ATM does not have enough total cash for this withdrawal.');
    }

    const aiResult = await requestRecommendation({
      amount,
      inventory: inventory.currentCounts,
      atmId,
      timestamp
    });

    if (!aiResult) {
      throw httpError(409, 'No valid denomination combination is available for this amount.');
    }

    const recommendedNotes = normalizeCounts(aiResult);
    const recommendation = await createRecommendation({
      atmId,
      requestAmount: amount,
      recommendedNotes,
      remainingInventory: normalizeCounts(aiResult.remainingInventory),
      riskScore: Number(aiResult.riskScore || 0),
      forecastSnapshot: aiResult.forecastSnapshot || {},
      accepted: false,
      aiStatus: aiResult.aiStatus || 'ai',
      timestamp: new Date(timestamp)
    });

    res.status(201).json({
      recommendationId: recommendation._id,
      notes_100: recommendedNotes.notes_100,
      notes_200: recommendedNotes.notes_200,
      notes_500: recommendedNotes.notes_500,
      remainingInventory: recommendation.remainingInventory,
      riskScore: recommendation.riskScore,
      forecastSnapshot: recommendation.forecastSnapshot,
      aiStatus: recommendation.aiStatus,
      explanation: aiResult.explanation
    });
  } catch (error) {
    next(error);
  }
});

router.post('/confirm', async (req, res, next) => {
  try {
    const atmId = req.body.atmId || config.defaultAtmId;
    const businessDate = req.body.date || todayKey();
    const timestamp = req.body.timestamp || new Date().toISOString();
    const inventory = await getInventory(atmId, businessDate);

    if (!inventory) {
      throw httpError(404, 'Start the ATM day before confirming withdrawals.');
    }

    let amount;
    let notes;
    let recommendation = null;

    if (req.body.recommendationId) {
      recommendation = await getRecommendation(req.body.recommendationId);

      if (!recommendation) {
        throw httpError(404, 'Recommendation not found.');
      }

      amount = recommendation.requestAmount;
      notes = normalizeCounts(recommendation.recommendedNotes);
    } else {
      amount = validateAmount(req.body.amount);
      notes = normalizeCounts(req.body.notes || req.body);
    }

    if (cashValue(notes) !== amount) {
      throw httpError(400, 'Dispensed notes must equal the requested amount.');
    }

    if (!hasEnoughNotes(inventory.currentCounts, notes)) {
      throw httpError(409, 'ATM inventory cannot satisfy the selected notes.');
    }

    const updatedInventory = {
      ...inventory,
      currentCounts: subtractCounts(inventory.currentCounts, notes)
    };
    const savedInventory = await saveInventory(updatedInventory);

    const [transaction] = await insertTransactions([
      {
        atmId,
        timestamp: new Date(timestamp),
        amount,
        ...notes,
        source: 'confirmed'
      }
    ]);

    if (recommendation) {
      recommendation.accepted = true;
      await saveRecommendation(recommendation);
    }

    res.json({
      transaction,
      inventory: savedInventory
    });
  } catch (error) {
    next(error);
  }
});

export default router;
