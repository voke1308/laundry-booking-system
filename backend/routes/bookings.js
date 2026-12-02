import { Router } from 'express';
import Joi from 'joi';
import mongoose from 'mongoose';
import Booking, { BOOKING_STATUSES, PICKUP_SLOTS, RESERVED_STATUSES } from '../models/Booking.js';
import { calculatePrice, ITEM_PRICES } from '../utils/pricing.js';

const router = Router();
const maxQuantity = 99;
const dateInIndia = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit',
});

function minPickupDate() {
  const date = new Date(dateInIndia.format(new Date()));
  date.setUTCDate(date.getUTCDate() + 7);
  return date.toISOString().slice(0, 10);
}

const pickupDateSchema = Joi.string().pattern(/^\d{4}-\d{2}-\d{2}$/).custom((value, helpers) => {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
    return helpers.message({ custom: 'Pickup date must be a valid calendar date' });
  }
  if (value < minPickupDate()) {
    return helpers.message({ custom: 'Pickup date must be at least 7 days from today' });
  }
  return value;
}).required();

const bookingSchema = Joi.object({
  name: Joi.string().trim().min(2).max(120).required(),
  phone: Joi.string().trim().pattern(/^\d{10}$/).required(),
  address: Joi.string().trim().min(5).max(500).required(),
  serviceType: Joi.string().valid(...Object.keys(ITEM_PRICES)).required(),
  items: Joi.object().pattern(Joi.string(), Joi.number().integer().min(1).max(maxQuantity))
    .min(1).required(),
  pickupDate: pickupDateSchema,
  pickupSlot: Joi.string().valid(...PICKUP_SLOTS).required(),
});

router.get('/options', (req, res) => {
  res.json({ prices: ITEM_PRICES, minPickupDate: minPickupDate(), maxQuantity });
});

router.get('/slots', async (req, res, next) => {
  const { value, error } = pickupDateSchema.validate(req.query.date);
  if (error) return res.status(400).json({ message: error.message });
  try {
    const taken = await Booking.distinct('pickupSlot', {
      pickupDate: new Date(value),
      status: { $in: RESERVED_STATUSES },
    });
    return res.json({ slots: PICKUP_SLOTS.filter((slot) => !taken.includes(slot)) });
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req, res, next) => {
  const { value, error } = bookingSchema.validate(req.body, { abortEarly: false });
  if (error) {
    return res.status(400).json({ message: error.details.map((detail) => detail.message).join('. ') });
  }
  if (Object.keys(value.items).some((item) => !Object.hasOwn(ITEM_PRICES[value.serviceType], item))) {
    return res.status(400).json({ message: 'Select items offered by the chosen service' });
  }
  try {
    const booking = await Booking.create({
      ...value,
      pickupDate: new Date(value.pickupDate),
      price: calculatePrice(value.serviceType, value.items),
    });
    return res.status(201).json(booking);
  } catch (err) {
    next(err);
  }
});

router.get('/', async (req, res, next) => {
  try {
    res.json(await Booking.find().sort({ createdAt: -1 }));
  } catch (err) {
    next(err);
  }
});

router.param('id', (req, res, next, id) => {
  if (!mongoose.isObjectIdOrHexString(id)) {
    return res.status(400).json({ message: 'Invalid booking ID' });
  }
  next();
});

router.patch('/:id/status', async (req, res, next) => {
  const { status } = req.body ?? {};
  if (!BOOKING_STATUSES.includes(status)) {
    return res.status(400).json({ message: 'Invalid status' });
  }
  try {
    const updated = await Booking.findByIdAndUpdate(req.params.id, { status }, { new: true });
    if (!updated) return res.status(404).json({ message: 'Booking not found' });
    return res.json(updated);
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const deleted = await Booking.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: 'Booking not found' });
    return res.json({ message: 'Deleted' });
  } catch (err) {
    next(err);
  }
});

export default router;
