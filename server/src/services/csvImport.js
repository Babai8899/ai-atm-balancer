import { parse } from 'csv-parse/sync';

import { config } from '../config.js';
import { normalizeCounts } from './cash.js';

function pick(row, keys) {
  for (const key of keys) {
    if (row[key] !== undefined && row[key] !== '') {
      return row[key];
    }
  }

  return undefined;
}

function parseInteger(value, fallback = 0) {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export function parseTransactionsCsv(buffer, atmId = config.defaultAtmId) {
  const content = buffer.toString('utf8');
  const rows = parse(content, {
    columns: true,
    skip_empty_lines: true,
    trim: true
  });

  return rows.map((row, index) => {
    const timestampValue = pick(row, ['timestamp', 'datetime', 'date']);
    const amount = parseInteger(pick(row, ['amount', 'withdrawal_amount']));
    const counts = normalizeCounts({
      notes_100: pick(row, ['notes_100', 'note_100', '100']),
      notes_200: pick(row, ['notes_200', 'note_200', '200']),
      notes_500: pick(row, ['notes_500', 'note_500', '500'])
    });

    const timestamp = timestampValue ? new Date(timestampValue) : new Date();

    if (Number.isNaN(timestamp.getTime())) {
      const error = new Error(`Invalid timestamp on row ${index + 2}`);
      error.status = 400;
      throw error;
    }

    if (!Number.isInteger(amount) || amount <= 0 || amount % 100 !== 0) {
      const error = new Error(`Invalid amount on row ${index + 2}`);
      error.status = 400;
      throw error;
    }

    return {
      atmId,
      timestamp,
      amount,
      ...counts,
      source: 'uploaded'
    };
  });
}
