import mongoose from 'mongoose';

const noteCountSchema = new mongoose.Schema(
  {
    notes_100: { type: Number, required: true, min: 0, default: 0 },
    notes_200: { type: Number, required: true, min: 0, default: 0 },
    notes_500: { type: Number, required: true, min: 0, default: 0 }
  },
  { _id: false }
);

const recommendationSchema = new mongoose.Schema(
  {
    atmId: { type: String, required: true, default: 'ATM-001', index: true },
    requestAmount: { type: Number, required: true, min: 100 },
    recommendedNotes: { type: noteCountSchema, required: true },
    remainingInventory: { type: noteCountSchema, required: true },
    riskScore: { type: Number, min: 0, max: 1, default: 0 },
    forecastSnapshot: { type: mongoose.Schema.Types.Mixed, default: {} },
    accepted: { type: Boolean, default: false, index: true },
    aiStatus: { type: String, default: 'ai' },
    timestamp: { type: Date, default: Date.now, index: true }
  },
  { timestamps: true }
);

export const Recommendation = mongoose.model('Recommendation', recommendationSchema);
