import { isMongoConnected } from '../db.js';
import { Inventory } from '../models/Inventory.js';
import { Recommendation } from '../models/Recommendation.js';
import { Transaction } from '../models/Transaction.js';
import { memoryStore } from './memoryStore.js';

function serialize(document) {
  if (!document) {
    return null;
  }

  if (typeof document.toObject === 'function') {
    return document.toObject();
  }

  return document;
}

export async function insertTransactions(records) {
  if (isMongoConnected()) {
    const saved = await Transaction.insertMany(records, { ordered: false });
    return saved.map(serialize);
  }

  return memoryStore.insertTransactions(records);
}

export async function listTransactions(limit = 500) {
  if (isMongoConnected()) {
    const items = await Transaction.find().sort({ timestamp: -1 }).limit(limit).lean();
    return items;
  }

  return memoryStore.listTransactions(limit);
}

export async function upsertInventory(record) {
  if (isMongoConnected()) {
    const saved = await Inventory.findOneAndUpdate(
      { atmId: record.atmId, businessDate: record.businessDate },
      record,
      { new: true, upsert: true, setDefaultsOnInsert: true }
    ).lean();
    return saved;
  }

  return memoryStore.upsertInventory(record);
}

export async function getInventory(atmId, businessDate) {
  if (isMongoConnected()) {
    return Inventory.findOne({ atmId, businessDate }).lean();
  }

  return memoryStore.getInventory(atmId, businessDate);
}

export async function saveInventory(inventory) {
  if (isMongoConnected()) {
    return Inventory.findByIdAndUpdate(inventory._id, inventory, { new: true }).lean();
  }

  return memoryStore.saveInventory(inventory);
}

export async function createRecommendation(record) {
  if (isMongoConnected()) {
    const saved = await Recommendation.create(record);
    return serialize(saved);
  }

  return memoryStore.createRecommendation(record);
}

export async function getRecommendation(id) {
  if (isMongoConnected()) {
    return Recommendation.findById(id).lean();
  }

  return memoryStore.getRecommendation(id);
}

export async function saveRecommendation(recommendation) {
  if (isMongoConnected()) {
    return Recommendation.findByIdAndUpdate(
      recommendation._id,
      recommendation,
      { new: true }
    ).lean();
  }

  return memoryStore.saveRecommendation(recommendation);
}
