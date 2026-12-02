import React, { useEffect, useState } from 'react';
import api from '../api.js';

const INR = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' });
const services = { WASH_FOLD: 'Wash & Fold', WASH_IRON: 'Wash & Iron', DRY_CLEAN: 'Dry Clean' };
const initialForm = {
  name: '', phone: '', address: '', serviceType: 'WASH_FOLD', pickupDate: '', pickupSlot: '',
};

export default function BookingForm({ onCreated, reloadKey }) {
  const [form, setForm] = useState(initialForm);
  const [options, setOptions] = useState(null);
  const [items, setItems] = useState({});
  const [availability, setAvailability] = useState(null);
  const [slotRefresh, setSlotRefresh] = useState(0);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    api.get('/bookings/options', { signal })
      .then(({ data }) => setOptions(data))
      .catch(() => { if (!signal.aborted) setError('Could not load booking options. Refresh to retry.'); });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (!form.pickupDate) return;
    const controller = new AbortController();
    const { signal } = controller;
    api.get('/bookings/slots', { params: { date: form.pickupDate }, signal })
      .then(({ data }) => {
        setAvailability({ date: form.pickupDate, slots: data.slots });
        setForm((current) => current.pickupDate === form.pickupDate && !data.slots.includes(current.pickupSlot)
          ? { ...current, pickupSlot: '' }
          : current);
      })
      .catch((err) => {
        if (!signal.aborted) {
          setAvailability({ date: form.pickupDate, slots: [] });
          setError(err.response?.data?.message || 'Could not load pickup windows.');
        }
      });
    return () => controller.abort();
  }, [form.pickupDate, reloadKey, slotRefresh]);

  const prices = options?.prices[form.serviceType] ?? {};
  const estimate = Object.entries(items).reduce((total, [item, quantity]) => total + (prices[item] || 0) * quantity, 0);
  const slots = availability?.date === form.pickupDate ? availability.slots : null;

  function change({ target: { name, value } }) {
    setForm((current) => ({
      ...current,
      [name]: value,
      ...(name === 'pickupDate' ? { pickupSlot: '' } : {}),
    }));
    if (name === 'serviceType') setItems({});
    if (name === 'pickupDate') setAvailability(null);
    setError('');
    setMessage('');
  }

  async function submit(event) {
    event.preventDefault();
    const selectedItems = Object.fromEntries(Object.entries(items).filter(([, quantity]) => quantity > 0));
    if (!Object.keys(selectedItems).length) {
      setError('Select at least one item.');
      return;
    }
    setSaving(true);
    setError('');
    setMessage('');
    try {
      const { data } = await api.post('/bookings', { ...form, items: selectedItems });
      setMessage(`Booked for ${form.pickupDate}, ${form.pickupSlot} IST. Total ${INR.format(data.price)}.`);
      setForm(initialForm);
      setAvailability(null);
      setItems({});
      onCreated();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not create the booking.');
      if (err.response?.status === 409) {
        setForm((current) => ({ ...current, pickupSlot: '' }));
        setAvailability(null);
        setSlotRefresh((current) => current + 1);
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit}>
      <div className="row">
        <label>Name<input name="name" value={form.name} onChange={change} minLength={2} maxLength={120} required /></label>
        <label>Phone<input name="phone" type="tel" inputMode="numeric" pattern="[0-9]{10}" value={form.phone} onChange={change} required /></label>
      </div>
      <label>Pickup address<textarea name="address" value={form.address} onChange={change} minLength={5} maxLength={500} required /></label>
      <div className="row">
        <label>Service
          <select name="serviceType" value={form.serviceType} onChange={change}>
            {Object.entries(services).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
        <label>Pickup date
          <input name="pickupDate" type="date" value={form.pickupDate} min={options?.minPickupDate} onChange={change} required disabled={!options} />
        </label>
        <label>Pickup window (IST)
          <select name="pickupSlot" value={form.pickupSlot} onChange={change} disabled={!slots?.length} required>
            <option value="">{!form.pickupDate ? 'Select a date' : !slots ? 'Loading windows…' : slots.length ? 'Select a window' : 'No windows available'}</option>
            {slots?.map((slot) => <option key={slot} value={slot}>{slot}</option>)}
          </select>
        </label>
      </div>
      <fieldset>
        <legend>Items</legend>
        <div className="items">
          {Object.entries(prices).map(([item, price]) => (
            <label key={item}>
              <span className="item-name">{item}</span> <span className="muted">{INR.format(price)} each</span>
              <input aria-label={item + ' quantity'} type="number" min="0" max={options.maxQuantity} step="1" value={items[item] || ''}
                onChange={(event) => setItems((current) => ({ ...current, [item]: event.target.valueAsNumber || 0 }))} />
            </label>
          ))}
        </div>
      </fieldset>
      <div className="form-footer">
        <strong>Estimated total {INR.format(estimate)}</strong>
        <button type="submit" disabled={saving || !form.pickupSlot}>{saving ? 'Saving…' : 'Book pickup'}</button>
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      {message && <p role="status">{message}</p>}
    </form>
  );
}
