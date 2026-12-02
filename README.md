# Laundry Slot Booking System

A MERN app for booking a laundry pickup. Choose a service, enter item quantities, and select an available pickup window. The order board groups bookings by status and lets the operator update or delete them.

- **React and Vite** render the booking form, live estimate, availability, and order board.
- **Express and Joi** validate contact details, item quantities, pickup dates, and service choices. The API calculates the final price using the same rate catalog it sends to the form.
- **MongoDB and Mongoose** store bookings. A partial unique index reserves one order per date and pickup window, including when requests arrive concurrently. Cancelling or deleting a booking releases the window. Existing bookings with only a pickup date remain visible.

## Run locally

Requirements are Node.js 20.19+ or 22.12+ and MongoDB 6.0+. Start MongoDB on `127.0.0.1:27017` or set `MONGODB_URI` in `backend/.env`.

In one terminal, start the API:

```bash
cd backend
npm ci
npm start
```

In another terminal, start Vite:

```bash
cd frontend
npm ci
npm run dev
```

Open [localhost:5173](http://localhost:5173). Vite forwards `/api` to `127.0.0.1:5000`. If you change the backend `PORT`, set `LAUNDRY_API_TARGET` in the frontend terminal before starting Vite. Run `npm run build` in `frontend` to create the production assets.

## Demo

1. Pick **Wash & Fold** and enter two shirts and one towel. The estimate is **₹105**.
2. Select a date at least seven days ahead and choose one of the available IST windows.
3. Book the pickup and find it under **Pending**. Move it to **In Progress**, **Completed**, or **Cancelled**.
4. Reopen the same pickup date after cancellation to see the window available again.

Use fictional contact details for this local demo. The order board and its API have no user accounts or role-based access. The API binds to localhost.

## API

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/health` | Check that the API is running |
| GET | `/api/bookings/options` | Get service rates, quantity limits, and the earliest pickup date |
| GET | `/api/bookings/slots?date=YYYY-MM-DD` | List open pickup windows |
| POST | `/api/bookings` | Create a booking with a `pickupDate` and `pickupSlot` |
| GET | `/api/bookings` | List bookings newest first |
| PATCH | `/api/bookings/:id/status` | Set the booking status |
| DELETE | `/api/bookings/:id` | Delete a booking |

If another request takes the same pickup window, the API returns `409 Conflict` and the form refreshes the available windows. The demo uses three fixed windows per day with one booking per window.
