# CoWork Hub Backend — Setup Guide

## Prerequisites
- Node.js 18+
- MongoDB 6+ (local or Atlas)

## Quick Start

```bash
cd backend
cp .env.example .env
# Edit .env — add your MONGO_URI and set strong JWT secrets
npm install
npm run seed     # Seeds DB with 3 centers, 5 clients, seats, bookings, expenses
npm run dev      # Starts API server on :5000
```

## Environment Variables

| Variable | Description | Default |
|---|---|---|
| `PORT` | Server port | `5000` |
| `MONGO_URI` | MongoDB connection string | `mongodb://localhost:27017/cowork-hub` |
| `JWT_ACCESS_SECRET` | Secret for 15-min access tokens | *(required)* |
| `JWT_REFRESH_SECRET` | Secret for 7-day refresh tokens | *(required)* |
| `NODE_ENV` | `development` or `production` | `development` |
| `CLIENT_URL` | React app origin for CORS | `http://localhost:3000` |

## API Endpoints

### Auth — `/api/auth`
| Method | Path | Role | Description |
|---|---|---|---|
| POST | `/register` | public | Register (first user → super_admin) |
| POST | `/login` | public | Login → returns accessToken + sets cookie |
| POST | `/refresh` | public | Refresh access token via cookie |
| POST | `/logout` | public | Clear refresh token |
| POST | `/logout-all` | auth | Revoke all sessions |
| GET  | `/me` | auth | Current user info |
| PATCH | `/change-password` | auth | Change password (revokes all sessions) |
| GET  | `/users` | admin+ | List all users |
| POST | `/users` | admin+ | Create user |
| PATCH | `/users/:id` | admin+ | Update user |
| DELETE | `/users/:id` | super_admin | Delete user |

### Centers — `/api/centers`
| Method | Path | Role | Description |
|---|---|---|---|
| GET | `/` | auth | List centers (scoped to user) |
| GET | `/:id` | auth | Get center |
| POST | `/` | admin+ | Create center |
| PUT | `/:id` | admin+ | Update center |
| DELETE | `/:id` | super_admin | Delete center |

### Clients — `/api/clients`
| Method | Path | Role | Query Params |
|---|---|---|---|
| GET | `/` | auth | `center`, `search`, `status`, `sortBy`, `page`, `limit` |
| GET | `/:id` | auth | — |
| POST | `/` | manager+ | — |
| PUT | `/:id` | manager+ | — |
| DELETE | `/:id` | admin+ | — |

### Seats — `/api/seats`
| Method | Path | Role | Description |
|---|---|---|---|
| GET | `/` | auth | List seats (`center`, `floor`, `status`) |
| GET | `/:id` | auth | Get seat |
| POST | `/` | admin+ | Create seat |
| PUT | `/:id` | manager+ | Update seat |
| PATCH | `/:id/assign` | manager+ | Assign seat to client |
| PATCH | `/:id/release` | manager+ | Release seat |
| PATCH | `/:id/ready` | manager+ | Mark seat as ready |
| DELETE | `/:id` | admin+ | Delete seat |

### Bookings — `/api/bookings`
| Method | Path | Role |
|---|---|---|
| GET | `/` | auth |
| GET | `/:id` | auth |
| POST | `/` | manager+ |
| PUT | `/:id` | manager+ |
| PATCH | `/:id/confirm` | staff+ |
| PATCH | `/:id/reject` | staff+ |
| PATCH | `/:id/cancel` | auth |
| DELETE | `/:id` | admin+ |

### Expenses — `/api/expenses`
| Method | Path | Role |
|---|---|---|
| GET | `/` | auth |
| GET | `/:id` | auth |
| POST | `/` | manager+ |
| PUT | `/:id` | manager+ |
| DELETE | `/:id` | admin+ |

### Notifications — `/api/notifications`
| Method | Path | Description |
|---|---|---|
| GET | `/` | List notifications |
| POST | `/` | Create notification |
| PATCH | `/:id/read` | Mark one as read |
| PATCH | `/read-all` | Mark all as read |

### Dashboard — `/api/dashboard`
| Method | Path | Description |
|---|---|---|
| GET | `/stats?center=<id>` | Revenue, expenses, profit, occupancy, counts |
| GET | `/revenue-trend?center=<id>` | Monthly revenue trend |
| GET | `/expense-breakdown?center=<id>` | Expenses by category |

## Role Permissions

| Action | staff | manager | admin | super_admin |
|---|:---:|:---:|:---:|:---:|
| Read all data | ✅ | ✅ | ✅ | ✅ |
| Confirm/reject bookings | ✅ | ✅ | ✅ | ✅ |
| Create/edit clients, bookings, expenses | ❌ | ✅ | ✅ | ✅ |
| Delete clients, create seats | ❌ | ❌ | ✅ | ✅ |
| Manage centers, users | ❌ | ❌ | ✅ | ✅ |
| Delete centers, promote to super_admin | ❌ | ❌ | ❌ | ✅ |

## Auth Flow

```
Login → POST /api/auth/login
  ← accessToken (15 min, keep in memory)
  ← refreshToken (7 days, httpOnly cookie)

On expiry → POST /api/auth/refresh  (cookie sent automatically)
  ← new accessToken
  ← new refreshToken (rotation)

Logout → POST /api/auth/logout
  ← clears cookie, removes token from DB
```

## Seed Data

After `npm run seed`:
- **3 Centers:** Downtown SF, Midtown SF, San Jose
- **5 Clients:** Alice Johnson, Bob Wilson, Carol Martinez, David Chen, Emma Davis
- **11 Seats:** Mix of desks and meeting rooms across centers
- **4 Bookings:** Pending and confirmed bookings
- **6 Expenses:** Rent, utilities, internet, maintenance, marketing, supplies
- **3 Notifications:** Booking request, pending client, system alert
