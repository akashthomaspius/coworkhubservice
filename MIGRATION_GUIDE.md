# MongoDB to PostgreSQL Migration Guide

This document outlines the changes made to migrate CoWork Hub from MongoDB to PostgreSQL.

## Overview

The CoWork Hub backend has been successfully migrated from MongoDB (with Mongoose ODM) to PostgreSQL (with Sequelize ORM). This migration improves:
- **ACID compliance** for transactional integrity
- **Relational data model** for better data consistency
- **SQL query capabilities** for complex reporting
- **Industry standard** database for scalability

## Changes Made

### 1. **Dependencies Updated**
- Removed: `mongoose@^8.0.3`
- Added: 
  - `pg@^8.11.3` (PostgreSQL client)
  - `sequelize@^6.35.2` (ORM)

**Update your dependencies:**
```bash
npm install
```

### 2. **Environment Configuration**

**Before (.env.example):**
```
MONGO_URI=mongodb://localhost:27017/cowork-hub
```

**After (.env.example):**
```
DATABASE_URL=postgresql://user:password@localhost:5432/cowork_hub
```

Create a `.env` file based on `.env.example` and set your PostgreSQL connection string.

### 3. **Database Connection**

**File:** `config/db.js`

The connection now uses Sequelize instead of Mongoose:
- Automatic model synchronization with `sequelize.sync()`
- Connection pooling (5 max, 0 min, 30s timeout)
- Raw SQL logging in development mode

### 4. **Model Changes**

All models in `models/` have been converted from Mongoose schemas to Sequelize models:

#### ID Field
- **Mongoose:** ObjectId (auto-generated)
- **Sequelize:** UUID v4 (auto-generated)

#### Relationships
- **Mongoose:** `ref` with `.populate()`
- **Sequelize:** Foreign keys with `.include()`

**Example Model Changes:**

**Before (Mongoose):**
```javascript
const clientSchema = new mongoose.Schema({
  center: { type: mongoose.Schema.Types.ObjectId, ref: 'Center', required: true }
});
```

**After (Sequelize):**
```javascript
const Client = sequelize.define('Client', {
  centerId: {
    type: DataTypes.UUID,
    references: { model: Center, key: 'id' }
  }
});
Client.belongsTo(Center, { foreignKey: 'centerId' });
```

#### JSON Fields
- **Mongoose:** Nested arrays/objects in documents
- **Sequelize:** JSON datatype (native PostgreSQL JSONB)

Example - refresh tokens:
```javascript
// Mongoose
user.refreshTokens = [{ token: hash, createdAt: Date }]

// Sequelize
user.set('refreshTokens', [{ token: hash, createdAt: Date }])
```

### 5. **Route Changes**

All routes have been updated to use Sequelize methods:

| Mongoose | Sequelize |
|----------|-----------|
| `.findById()` | `.findByPk()` |
| `.find()` | `.findAll()` |
| `.findByIdAndUpdate()` | `.update()` on instance |
| `.findByIdAndDelete()` | `.destroy({ where })` |
| `.countDocuments()` | `.count()` |
| `.populate('ref')` | `.include([{ model, as }])` |
| `.sort()` | `.order([['field', 'ASC']])` |
| `.limit().skip()` | `.limit().offset()` |
| `.aggregate()` | `.findAll({ attributes, group })` |
| `.updateMany()` | `.update({}, { where })` |

### 6. **Query Operators**

MongoDB operators have been replaced with Sequelize/PostgreSQL operators:

| MongoDB | Sequelize | SQL |
|---------|-----------|-----|
| `{ $in: [...] }` | `{ [Op.in]: [...] }` | `IN (...)` |
| `{ $regex: ... }` | `{ [Op.iLike]: '%..%' }` | `ILIKE` |
| `{ $sum: 1 }` | `fn('SUM', col('field'))` | `SUM(field)` |
| `.sort('-field')` | `.order([['field', 'DESC']])` | `ORDER BY DESC` |

### 7. **Updated Files**

#### Core Files
- `config/db.js` - Database connection configuration
- `models/index.js` - Model relationships and exports
- `server.js` - Sequelize initialization
- `.env.example` - Environment variables
- `package.json` - Dependencies

#### Models (All in `models/`)
- `User.js` - User with UUID, password hashing, JWT helpers
- `Center.js` - Center locations and details
- `Client.js` - Clients with foreign key to Center
- `Seat.js` - Seats with foreign keys to Center and Client
- `Booking.js` - Bookings with foreign key to Center
- `Expense.js` - Expenses with foreign key to Center
- `Notification.js` - Notifications with foreign key to Center

#### Routes (All in `routes/`)
- `auth.js` - Authentication endpoints
- `centers.js` - Center CRUD operations
- `clients.js` - Client management
- `seats.js` - Seat management and assignments
- `bookings.js` - Booking operations
- `expenses.js` - Expense tracking
- `notifications.js` - Notification management
- `dashboard.js` - Dashboard statistics and analytics

#### Middleware (All in `middleware/`)
- `auth.js` - JWT protection and role-based access control

## Setup Instructions

### 1. Prerequisites
- **Node.js** 18+
- **PostgreSQL** 12+ (local or cloud)

### 2. Install PostgreSQL

**Windows:**
```bash
# Install PostgreSQL from https://www.postgresql.org/download/windows/
# Or use Chocolatey
choco install postgresql
```

**macOS:**
```bash
brew install postgresql@15
brew services start postgresql@15
```

**Linux (Ubuntu):**
```bash
sudo apt-get update
sudo apt-get install postgresql postgresql-contrib
```

### 3. Create Database

```bash
# Connect as postgres user
psql -U postgres

# Create database
CREATE DATABASE cowork_hub;

# (Optional) Create a dedicated user
CREATE USER coworkhub_user WITH PASSWORD 'your_secure_password';
ALTER ROLE coworkhub_user CREATEDB;
GRANT ALL PRIVILEGES ON DATABASE cowork_hub TO coworkhub_user;
```

### 4. Configure Environment

```bash
cd backend
cp .env.example .env
```

Edit `.env`:
```
PORT=5000
DATABASE_URL=postgresql://coworkhub_user:password@localhost:5432/cowork_hub
JWT_ACCESS_SECRET=your-secret-key-here
JWT_REFRESH_SECRET=your-refresh-secret-here
NODE_ENV=development
CLIENT_URL=http://localhost:3000
```

### 5. Install Dependencies

```bash
npm install
```

### 6. Initialize Database & Seed

```bash
# Install dependencies (which includes sequelize)
npm install

# Start the server (creates tables automatically via sequelize.sync())
npm run dev

# In another terminal, run seed script if available
npm run seed
```

The tables will be automatically created when the server starts:
- `users`
- `centers`
- `clients`
- `seats`
- `bookings`
- `expenses`
- `notifications`
- `usercenters` (junction table for many-to-many relationship)

### 7. Verify Setup

```bash
# Check tables were created
psql -U coworkhub_user -d cowork_hub -c "\dt"

# Check seed data
psql -U coworkhub_user -d cowork_hub -c "SELECT COUNT(*) FROM centers;"
```

## Testing

### API Testing with cURL

```bash
# Register first user (becomes super_admin)
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Admin","email":"admin@example.com","password":"securepass123"}'

# Login
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@example.com","password":"securepass123"}' \
  -c cookies.txt

# Get centers (requires auth)
curl -X GET http://localhost:5000/api/centers \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -b cookies.txt

# Health check
curl http://localhost:5000/api/health
```

## Troubleshooting

### Connection Issues
```
Error: connect ECONNREFUSED 127.0.0.1:5432
```
- Ensure PostgreSQL is running: `brew services start postgresql` (macOS) or service startup (Windows/Linux)
- Verify DATABASE_URL in .env is correct
- Check PostgreSQL is listening on port 5432: `netstat -an | grep 5432`

### Database Already Exists
```bash
# Drop and recreate
psql -U postgres -c "DROP DATABASE cowork_hub;"
psql -U postgres -c "CREATE DATABASE cowork_hub;"
```

### Wrong Credentials
```bash
# Reset user password
psql -U postgres
ALTER USER coworkhub_user WITH PASSWORD 'new_password';
```

### Models Not Syncing
- Ensure `require('./models')` is called in `server.js` before migrations
- Check `NODE_ENV` is not production (which skips auto-sync for safety)
- Manually sync: Run `sequelize.sync({ force: true })` to recreate tables

## Migration Checklist

- [x] Install PostgreSQL
- [x] Create database and user
- [x] Update `.env.example` with DATABASE_URL
- [x] Update `package.json` dependencies
- [x] Convert all Mongoose models to Sequelize
- [x] Update database connection configuration
- [x] Migrate all route handlers to Sequelize methods
- [x] Update middleware for new model structure
- [x] Test all API endpoints
- [x] Document changes in this guide

## Performance Considerations

### Indexes
PostgreSQL automatically indexes primary keys and foreign keys. For better performance on common queries:

```sql
-- Add indexes for common searches
CREATE INDEX idx_clients_center ON clients(center_id);
CREATE INDEX idx_clients_email ON clients(email);
CREATE INDEX idx_seats_center_number ON seats(center_id, number);
CREATE INDEX idx_bookings_date ON bookings(date DESC);
```

### Connection Pooling
Sequelize is configured with a connection pool of 5 max connections, suitable for development. For production, adjust in `config/db.js`:

```javascript
pool: {
  max: 20,     // production
  min: 5,
  acquire: 60000,
  idle: 10000
}
```

## Reverting (If Needed)

If you need to revert to MongoDB:
1. Git checkout to previous commit with Mongoose
2. Update `.env` with MONGO_URI
3. `npm install` to reinstall mongoose
4. This would lose any data added after migration

**Backup your PostgreSQL database before making changes:**
```bash
pg_dump -U coworkhub_user cowork_hub > backup.sql
```

## Next Steps

1. Update frontend API calls if needed (they should work unchanged)
2. Set up PostgreSQL backups for production
3. Consider adding database migrations tool (Sequelize-cli) for future schema changes
4. Load test with production data
5. Set up monitoring/alerts for database performance

---

For questions or issues, refer to:
- Sequelize documentation: https://sequelize.org/
- PostgreSQL documentation: https://www.postgresql.org/docs/
- Original MongoDB docs: https://docs.mongodb.com/
