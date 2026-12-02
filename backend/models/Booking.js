import mongoose from 'mongoose';

export const BOOKING_STATUSES = ['pending', 'in-progress', 'completed', 'cancelled'];
export const RESERVED_STATUSES = BOOKING_STATUSES.filter((status) => status !== 'cancelled');
export const PICKUP_SLOTS = ['09:00–11:00', '12:00–14:00', '16:00–18:00'];

const BookingSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    address: { type: String, required: true, trim: true },
    serviceType: {
      type: String,
      required: true,
      enum: ['WASH_FOLD', 'WASH_IRON', 'DRY_CLEAN'],
    },
    items: { type: Map, of: Number, default: {} },
    pickupDate: { type: Date, required: true },
    pickupSlot: { type: String, enum: PICKUP_SLOTS },
    price: { type: Number, required: true },
    status: {
      type: String,
      enum: BOOKING_STATUSES,
      default: 'pending',
    },
  },
  { timestamps: true }
);

BookingSchema.index(
  { pickupDate: 1, pickupSlot: 1 },
  {
    unique: true,
    partialFilterExpression: {
      pickupSlot: { $type: 'string' },
      status: { $in: RESERVED_STATUSES },
    },
  }
);

export default mongoose.model('Booking', BookingSchema);
