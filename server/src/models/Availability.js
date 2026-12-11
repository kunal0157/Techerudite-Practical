import mongoose from 'mongoose';

const windowSchema = new mongoose.Schema(
  {
    start: { type: Number, required: true, min: 0, max: 1439 },
    end: { type: Number, required: true, min: 1, max: 1439 },
  },
  { _id: false },
);

const availabilitySchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    date: { type: String, required: true },
    windows: [windowSchema],
  },
  { timestamps: true },
);

// One document per user per day. Also serves month range queries.
availabilitySchema.index({ userId: 1, date: 1 }, { unique: true });

export const Availability = mongoose.model('Availability', availabilitySchema);
