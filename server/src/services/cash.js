export const NOTE_FIELDS = ['notes_100', 'notes_200', 'notes_500'];
export const NOTE_VALUES = {
  notes_100: 100,
  notes_200: 200,
  notes_500: 500
};

export function todayKey(date = new Date()) {
  return date.toISOString().slice(0, 10);
}

export function normalizeCounts(counts = {}) {
  return {
    notes_100: Math.max(0, Number.parseInt(counts.notes_100 ?? counts[100] ?? 0, 10) || 0),
    notes_200: Math.max(0, Number.parseInt(counts.notes_200 ?? counts[200] ?? 0, 10) || 0),
    notes_500: Math.max(0, Number.parseInt(counts.notes_500 ?? counts[500] ?? 0, 10) || 0)
  };
}

export function cashValue(counts = {}) {
  const normalized = normalizeCounts(counts);
  return NOTE_FIELDS.reduce((total, field) => total + normalized[field] * NOTE_VALUES[field], 0);
}

export function subtractCounts(inventory, notes) {
  const current = normalizeCounts(inventory);
  const dispense = normalizeCounts(notes);
  return {
    notes_100: current.notes_100 - dispense.notes_100,
    notes_200: current.notes_200 - dispense.notes_200,
    notes_500: current.notes_500 - dispense.notes_500
  };
}

export function hasEnoughNotes(inventory, notes) {
  const remaining = subtractCounts(inventory, notes);
  return NOTE_FIELDS.every((field) => remaining[field] >= 0);
}

export function generateCombinations(amount, inventory) {
  const requestedAmount = Number(amount);
  const counts = normalizeCounts(inventory);

  if (!Number.isInteger(requestedAmount) || requestedAmount <= 0 || requestedAmount % 100 !== 0) {
    return [];
  }

  const combinations = [];
  const max500 = Math.min(Math.floor(requestedAmount / 500), counts.notes_500);

  for (let notes500 = max500; notes500 >= 0; notes500 -= 1) {
    const after500 = requestedAmount - notes500 * 500;
    const max200 = Math.min(Math.floor(after500 / 200), counts.notes_200);

    for (let notes200 = max200; notes200 >= 0; notes200 -= 1) {
      const after200 = after500 - notes200 * 200;

      if (after200 % 100 !== 0) {
        continue;
      }

      const notes100 = after200 / 100;

      if (notes100 <= counts.notes_100) {
        combinations.push({
          notes_100: notes100,
          notes_200: notes200,
          notes_500: notes500
        });
      }
    }
  }

  return combinations;
}

function stockoutPressure(remaining, forecastDemand) {
  const forecast = normalizeCounts(forecastDemand);

  return NOTE_FIELDS.reduce((risk, field) => {
    const expectedNeed = forecast[field];
    const after = remaining[field];
    const lowInventoryPenalty = after === 0 ? 0.3 : after <= 2 ? 0.12 : 0;
    const forecastGap = Math.max(0, expectedNeed - after) / Math.max(1, expectedNeed);
    return risk + forecastGap * 0.55 + lowInventoryPenalty;
  }, 0);
}

function balancePenalty(remaining) {
  const values = NOTE_FIELDS.map((field) => remaining[field]);
  const mean = values.reduce((sum, item) => sum + item, 0) / values.length;

  if (mean === 0) {
    return 0;
  }

  const variance = values.reduce((sum, item) => sum + (item - mean) ** 2, 0) / values.length;
  return Math.sqrt(variance) / mean;
}

export function recommendCash({ amount, inventory, forecastDemand = {} }) {
  const combinations = generateCombinations(amount, inventory);

  if (combinations.length === 0) {
    return null;
  }

  const scored = combinations.map((notes) => {
    const remaining = subtractCounts(inventory, notes);
    const noteCount = NOTE_FIELDS.reduce((total, field) => total + notes[field], 0);
    const risk = stockoutPressure(remaining, forecastDemand);
    const balance = balancePenalty(remaining);
    const score = risk * 100 + balance * 12 + noteCount * 0.15;

    return {
      notes,
      remaining,
      riskScore: Math.min(1, Math.max(0, risk / 3)),
      score
    };
  });

  scored.sort((a, b) => a.score - b.score);
  return scored[0];
}
