import React, { useState } from 'react';
import BookingForm from './components/BookingForm.jsx';
import BookingList from './components/BookingList.jsx';

export default function App() {
  const [reloadKey, setReloadKey] = useState(0);

  const refresh = () => setReloadKey((key) => key + 1);

  return (
    <div className="container">
      <div className="card">
        <h2>Laundry Booking</h2>
        <p className="muted">Schedule a pickup and track your laundry order.</p>
        <BookingForm onCreated={refresh} reloadKey={reloadKey} />
      </div>
      <div className="card">
        <h3>Bookings</h3>
        <BookingList reloadKey={reloadKey} onChanged={refresh} />
      </div>
    </div>
  );
}
