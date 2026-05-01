import crypto from 'crypto';

const state = {
  transactions: [],
  inventories: [],
  recommendations: []
};

function withId(record) {
  return {
    _id: crypto.randomUUID(),
    createdAt: new Date(),
    updatedAt: new Date(),
    ...record
  };
}

export const memoryStore = {
  insertTransactions(records) {
    const saved = records.map((record) => withId(record));
    state.transactions.push(...saved);
    return saved;
  },

  listTransactions(limit = 500) {
    return [...state.transactions]
      .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
      .slice(0, limit);
  },

  upsertInventory(record) {
    const index = state.inventories.findIndex(
      (item) => item.atmId === record.atmId && item.businessDate === record.businessDate
    );

    if (index >= 0) {
      state.inventories[index] = {
        ...state.inventories[index],
        ...record,
        updatedAt: new Date()
      };
      return state.inventories[index];
    }

    const saved = withId(record);
    state.inventories.push(saved);
    return saved;
  },

  getInventory(atmId, businessDate) {
    return state.inventories.find(
      (item) => item.atmId === atmId && item.businessDate === businessDate
    );
  },

  saveInventory(inventory) {
    const index = state.inventories.findIndex((item) => item._id === inventory._id);
    const updated = { ...inventory, updatedAt: new Date() };

    if (index >= 0) {
      state.inventories[index] = updated;
    }

    return updated;
  },

  createRecommendation(record) {
    const saved = withId(record);
    state.recommendations.push(saved);
    return saved;
  },

  getRecommendation(id) {
    return state.recommendations.find((item) => String(item._id) === String(id));
  },

  saveRecommendation(recommendation) {
    const index = state.recommendations.findIndex(
      (item) => String(item._id) === String(recommendation._id)
    );
    const updated = { ...recommendation, updatedAt: new Date() };

    if (index >= 0) {
      state.recommendations[index] = updated;
    }

    return updated;
  }
};
