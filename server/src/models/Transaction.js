import mongoose from 'mongoose';

const transactionSchema = new mongoose.Schema(
  {
    atmId: { type: String, default: 'ATM-001', index: true },
    timestamp: { type: Date, required: true, index: true },
    amount: { type: Number, required: true, min: 100 },
    notes_100: { type: Number, required: true, min: 0, default: 0 },
    notes_200: { type: Number, required: true, min: 0, default: 0 },
    notes_500: { type: Number, required: true, min: 0, default: 0 },
    source: {
      type: String,
      enum: ['uploaded', 'simulated', 'confirmed'],
      default: 'uploaded',
      index: true
    }
  },
  { timestamps: true }
);

export const Transaction = mongoose.model('Transaction', transactionSchema);
