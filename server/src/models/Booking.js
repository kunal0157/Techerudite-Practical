import mongoose from 'mongoose';

const bookingSchema = new mongoose.Schema(
  {
    linkId: { type: mongoose.Schema.Types.ObjectId, ref: 'BookingLink', required: true },
    date: { type: String, required: true },
    start: { type: Number, required: true },
    end: { type: Number, required: true },
    name: { type: String, required: true, trim: true, maxlength: 60 },
    email: { type: String, required: true, lowercase: true, trim: true },
  },
  { timestamps: true },
);

// The guarantee against double booking: the database rejects a second insert.
bookingSchema.index({ linkId: 1, date: 1, start: 1 }, { unique: true });

export const Booking = mongoose.model('Booking', bookingSchema);
