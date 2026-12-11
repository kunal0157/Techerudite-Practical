# Mini Calendly — Architecture Notes

## Stack
- **Database:** MongoDB + Mongoose (with in-memory fallback for local demos/tests)
- **Backend:** Express 5 (Node 22+), Zod validation, JWT in `httpOnly` cookies
- **Frontend:** React 19 + Vite + React Router

## Project layout
```text
server/src/
  models/      Mongoose schemas and unique indexes
  services/    Business logic (auth, availability, booking, schedule)
  routes/      Express route handlers
  middleware/  Auth, validation, error handling
  validation/  Zod request/query schemas
  store/       Storage selection and in-memory model fallback
  utils/       Time math, password hashing, AppError

client/src/
  pages/       Route views (Auth, Availability, Bookings, MyAvailability, Links, Booking, NotFound)
  components/  Shared UI (Calendar, HostLayout, PagedList, PeriodList)
  context/     App-wide storage status banner/context
  lib/         API client, time formatting, visitor localStorage helper
```

## Data model
| Collection | Fields | Index |
|---|---|---|
| `users` | `name`, `email`, `passwordHash` | unique `email` |
| `availabilities` | `userId`, `date`, `windows[{start, end}]` | unique `userId + date` |
| `bookinglinks` | `userId`, `token` | unique `token` |
| `bookings` | `linkId`, `date`, `start`, `end`, `name`, `email` | unique `linkId + date + start` |

`date` uses `YYYY-MM-DD`; `start` and `end` are stored as minutes from midnight.

## API endpoints
| Method | Path | Auth |
|---|---|---|
| `GET` | `/api/status` | No |
| `POST` | `/api/auth/register`, `/api/auth/login`, `/api/auth/logout` | No |
| `GET` | `/api/auth/me` | Yes |
| `POST` | `/api/availability` | Yes |
| `GET` | `/api/availability?when=&page=&limit=` | Yes |
| `GET` | `/api/bookings?when=&page=&limit=` | Yes |
| `POST` | `/api/links` | Yes |
| `GET` | `/api/links?page=&limit=` | Yes |
| `GET` | `/api/public/:token/dates?month=YYYY-MM` | No |
| `GET` | `/api/public/:token/slots?date=YYYY-MM-DD` | No |
| `POST` | `/api/public/:token/bookings` | No |

## Core rules
- Slots are 30 minutes aligned to each availability window start (trailing remainder < 30 minutes is ignored).
- All dates/times resolve against `APP_TIMEZONE` (`Asia/Kolkata` by default); past dates and times cannot be saved or booked.
- Overlapping availability windows on the same date are rejected via an atomic `updateOne` upsert.
- Double booking on a link is prevented by the `(linkId, date, start)` unique index.
- Unknown booking tokens return HTTP `404`.
