import express from 'express';
import mongoose from 'mongoose';
import morgan from 'morgan';
import dotenv from 'dotenv';
import bookingsRouter from './routes/bookings.js';
import Booking from './models/Booking.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/laundry_booking';

app.use(express.json());
app.use(morgan('dev'));

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.use('/api/bookings', bookingsRouter);

app.use((err, req, res, next) => {
  if (err.code === 11000 && err.keyPattern?.pickupSlot) {
    return res.status(409).json({ message: 'That pickup window is already booked' });
  }
  const status = err.status || 500;
  if (status >= 500) console.error('Booking API error:', err.name);
  return res.status(status).json({ message: status === 400 ? 'Invalid JSON request' : 'Booking request failed' });
});

mongoose
  .connect(MONGODB_URI)
  .then(() => Booking.init())
  .then(() => {
    console.log('Connected to MongoDB');
    app.listen(PORT, '127.0.0.1', () => console.log(`Server listening on port ${PORT}`));
  })
  .catch((err) => {
    console.error('MongoDB connection error:', err);
    process.exit(1);
  });
