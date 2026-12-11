# Mini Calendly

A lightweight scheduling app built with the MERN stack. Hosts can publish their availability and share booking links; visitors can pick 30-minute slots without double-booking.

Architecture notes and API details are in [PLAN.md](PLAN.md).

## Requirements

- Node.js 22.12+
- MongoDB 6+ on `localhost:27017` (or run `docker compose up -d`), or a MongoDB Atlas URI

## Setup

```bash
cd server
cp .env.example .env    # set JWT_SECRET (and MONGODB_URI if needed)
npm install
npm run dev             # API on http://localhost:4000

# in a second terminal
cd client
npm install
npm run dev             # app on http://localhost:5173
```

## Storage modes

On startup, the server connects to MongoDB. If MongoDB is unreachable, it falls back to an in-memory session store and the UI displays a demo-mode banner:

| Server log | Cause | UI state |
|---|---|---|
| `storage: database` | MongoDB connected at startup | Normal mode |
| `storage: session` | MongoDB unreachable at startup | Demo mode banner |

Session storage lives only in the server process and resets on restart. If the database disconnects while running in database mode, API requests return `503` instead of falling back to memory so bookings cannot diverge.

## Production build

```bash
cd client && npm run build
cd ../server && npm start   # serves API and built client on http://localhost:4000
```

In production, unknown `/book/:token` links return HTTP `404`. (In local dev, Vite handles client routing and renders the 404 screen with status `200`.)

Set `COOKIE_SECURE=true` when serving over HTTPS, and configure Express `trust proxy` if running behind a reverse proxy. If you change `APP_TIMEZONE`, set `VITE_APP_TIMEZONE` to match before building the client.

## Tests

```bash
cd server && npm test
```

Service tests run against the in-memory store and do not require a running MongoDB instance.

## Notes

- Slots are fixed at 30 minutes and use a single configured timezone (`Asia/Kolkata` by default).
- Each generated link tracks its own bookings independently.
- Visitor "Your bookings" history is stored in browser `localStorage` per link.
- Editing/deleting availability, cancelling bookings, and email notifications are not included.
