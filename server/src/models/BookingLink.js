import mongoose from 'mongoose';

const bookingLinkSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    token: { type: String, required: true, unique: true },
  },
  { timestamps: true },
);

export const BookingLink = mongoose.model('BookingLink', bookingLinkSchema);
