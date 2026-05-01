import mongoose from 'mongoose';

const noteCountSchema = new mongoose.Schema(
  {
    notes_100: { type: Number, required: true, min: 0, default: 0 },
    notes_200: { type: Number, required: true, min: 0, default: 0 },
    notes_500: { type: Number, required: true, min: 0, default: 0 }
  },
  { _id: false }
);

const refillEventSchema = new mongoose.Schema(
  {
    timestamp: { type: Date, default: Date.now },
    notes_100: { type: Number, min: 0, default: 0 },
    notes_200: { type: Number, min: 0, default: 0 },
    notes_500: { type: Number, min: 0, default: 0 },
    reason: { type: String, default: 'manual' }
  },
  { _id: false }
);

const inventorySchema = new mongoose.Schema(
  {
    atmId: { type: String, required: true, default: 'ATM-001', index: true },
    businessDate: { type: String, required: true, index: true },
    openingCounts: { type: noteCountSchema, required: true },
    currentCounts: { type: noteCountSchema, required: true },
    refillEvents: { type: [refillEventSchema], default: [] }
  },
  { timestamps: true }
);

inventorySchema.index({ atmId: 1, businessDate: 1 }, { unique: true });

export const Inventory = mongoose.model('Inventory', inventorySchema);
