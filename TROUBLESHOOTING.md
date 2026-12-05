# Troubleshooting Guide - PostgreSQL Migration

## Connection Issues

### Error: "connect ECONNREFUSED 127.0.0.1:5432"

**Cause:** PostgreSQL server is not running or not listening on port 5432

**Solution:**
```bash
# macOS - Start PostgreSQL
brew services start postgresql@15

# Linux - Start PostgreSQL
sudo systemctl start postgresql

# Windows - Start PostgreSQL service
# Open Services app and start "PostgreSQL 15"

# Verify it's running
psql -U postgres -c "SELECT version();"
```

---

### Error: "FATAL: role 'postgres' does not exist"

**Cause:** PostgreSQL not initialized or postgres user deleted

**Solution:**
```bash
# macOS - Reinitialize PostgreSQL
brew services stop postgresql@15
rm -rf /usr/local/var/postgres
brew postinstall postgresql@15
brew services start postgresql@15

# Linux - Reinitialize (may require sudo)
sudo -u postgres psql
```

---

### Error: "FATAL: password authentication failed for user 'postgres'"

**Cause:** Wrong password in .env DATABASE_URL

**Solution:**
```bash
# Check/reset PostgreSQL password
psql -U postgres -c "ALTER USER postgres PASSWORD 'new_password';"

# Update .env:
DATABASE_URL=postgresql://postgres:new_password@localhost:5432/cowork_hub
```

---

### Error: "database 'cowork_hub' does not exist"

**Cause:** Database not created

**Solution:**
```bash
# Create database
psql -U postgres -c "CREATE DATABASE cowork_hub;"

# Or connect as postgres then:
psql -U postgres
CREATE DATABASE cowork_hub;
\q
```

---

### Error: "Could not connect to server: No such file or directory"

**Cause:** PostgreSQL socket file not found (usually on fresh install)

**Solution:**
```bash
# macOS - Reinitialize PostgreSQL
brew uninstall postgresql@15
brew install postgresql@15
brew services start postgresql@15

# Linux - Fix socket location
# Ensure /var/run/postgresql/ exists and is writable
sudo mkdir -p /var/run/postgresql
sudo chown postgres:postgres /var/run/postgresql
sudo systemctl restart postgresql
```

---

## Database Issues

### Error: "relation 'users' does not exist"

**Cause:** Models not synced with database

**Solution:**
```bash
# 1. Verify .env DATABASE_URL is correct
cat backend/.env | grep DATABASE_URL

# 2. Restart server (auto-syncs models)
npm run dev

# 3. If still not working, manually check connection
psql -U postgres -d cowork_hub -c "\dt"
```

---

### Error: "Unexpected error when sequelizing: undefined is not a valid sequelize data type"

**Cause:** Incorrect DataType usage in model definition

**Solution:**
```javascript
// Wrong
const User = sequelize.define('User', {
  name: String  // ❌ Wrong
});

// Correct
const { DataTypes } = require('sequelize');
const User = sequelize.define('User', {
  name: DataTypes.STRING  // ✅ Correct
});
```

---

### Error: "foreign key constraint violated"

**Cause:** Trying to reference non-existent parent record

**Solution:**
```javascript
// Wrong - Center with this ID doesn't exist
const client = await Client.create({
  name: 'John',
  centerId: 'non-existent-id'  // ❌ Will fail
});

// Correct - Verify Center exists first
const center = await Center.findByPk(centerId);
if (!center) return res.status(404).json({ error: 'Center not found' });

const client = await Client.create({
  name: 'John',
  centerId  // ✅ Verified to exist
});
```

---

## Model & Query Issues

### Error: "Cannot find foreign key column"

**Cause:** Relationship not defined between models

**Solution:**
```bash
# 1. Check models/index.js for relationship definition
cat backend/models/index.js | grep "Client.belongsTo"

# Should show:
# Client.belongsTo(Center, { foreignKey: 'centerId' });

# 2. If missing, add it in models/index.js
# 3. Restart server
npm run dev
```

---

### Error: "include requires a sequelize instance"

**Cause:** Trying to include model that hasn't been initialized

**Solution:**
```javascript
// Wrong
const { Client } = require('./Client');  // Direct import
const booking = await Booking.findByPk(id, {
  include: [{ model: Client, as: 'client' }]  // ❌ Won't work
});

// Correct
const { Client, Booking } = require('./models');  // From models/index.js
const booking = await Booking.findByPk(id, {
  include: [{ model: Client, as: 'client' }]  // ✅ Works
});
```

---

### Error: "must have an alias"

**Cause:** Using wrong alias for included model

**Solution:**
```javascript
// Define relationship with alias
Center.hasMany(Client, { as: 'clients', foreignKey: 'centerId' });

// Use same alias in query
const center = await Center.findByPk(id, {
  include: [{ model: Client, as: 'clients' }]  // ✅ Must match
});

// WRONG - Would fail
const center = await Center.findByPk(id, {
  include: [{ model: Client, as: 'client' }]  // ❌ Wrong alias
});
```

---

### Error: "attribute is not on 'User'"

**Cause:** Using wrong column name

**Solution:**
```javascript
// Wrong - 'password' is not selected by default
const user = await User.findByPk(id);
await user.correctPassword('test123');  // ❌ password field not loaded

// Correct - Don't exclude password when you need it
const user = await User.findByPk(id);
if (!(await user.correctPassword('test123'))) {
  return res.status(401).json({ error: 'Wrong password' });  // ✅
}

// Or manually select
const user = await User.findByPk(id, {
  attributes: { exclude: [] }  // Include all
});
```

---

### Error: "must be an array"

**Cause:** Incorrect use of group by

**Solution:**
```javascript
// Wrong - group not an array
const stats = await Expense.findAll({
  group: 'category'  // ❌ Must be array
});

// Correct
const stats = await Expense.findAll({
  group: ['category']  // ✅ Array
});

// For multiple groups
const stats = await Expense.findAll({
  group: ['category', 'centerId']  // ✅ Multiple fields
});
```

---

## API & Route Issues

### Error: "Cannot read property 'id' of undefined"

**Cause:** User not authenticated or token invalid

**Solution:**
```javascript
// In route handler
router.get('/', protect, async (req, res, next) => {
  // After protect middleware, req.user should exist
  if (!req.user) {
    return res.status(401).json({ error: 'Not authenticated' });
  }
  
  const userId = req.user.id;  // ✅ Now safe
});
```

---

### Error: "Authorization header missing"

**Cause:** Client not sending JWT token

**Solution:**
```bash
# Wrong - No header
curl http://localhost:5000/api/centers

# Correct - Add Authorization header
curl -H "Authorization: Bearer YOUR_TOKEN" \
     http://localhost:5000/api/centers

# Get token first
TOKEN=$(curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@test.com","password":"password123"}' | jq -r '.accessToken')

echo $TOKEN  # Verify you got a token
```

---

### Error: "Cannot read property 'includes' of null"

**Cause:** Method doesn't exist or null value

**Solution:**
```javascript
// Wrong - No null check
const hasRole = req.user.role.includes('admin');  // ❌ Could fail

// Correct
const hasRole = req.user && req.user.role && req.user.role.includes('admin');  // ✅

// Or use optional chaining
const hasRole = req.user?.role?.includes('admin');  // ✅ (ES2020+)
```

---

## Performance Issues

### Slow "GET /api/clients" endpoint

**Cause:** Missing includes or N+1 queries

**Solution:**
```javascript
// Slow - Causes N+1 queries (N = number of clients)
const clients = await Client.findAll();
// Now each client needs center data = N more queries

// Fast - Single query with join
const clients = await Client.findAll({
  include: [{ model: Center, as: 'center' }]  // ✅ Single query
});
```

---

### Slow aggregation queries

**Cause:** Group by on unindexed column

**Solution:**
```bash
# Check if columns are indexed
psql -U postgres -d cowork_hub -c "\d centers"
# Look for "Indexes:" section

# Add index for frequently grouped column
psql -U postgres -d cowork_hub
CREATE INDEX idx_expenses_category ON expenses(category);
CREATE INDEX idx_bookings_status ON bookings(status);
\q
```

---

## Configuration Issues

### Error: "NODE_ENV is not set"

**Cause:** .env file not loaded

**Solution:**
```bash
# Check .env exists
ls -la backend/.env

# If missing, create it
cd backend
cp .env.example .env

# Edit .env with your values
# Then restart server
npm run dev
```

---

### Error: "Client is not running"

**Cause:** Sequelize connection pooling issue

**Solution:**
```javascript
// In config/db.js, increase pool size
pool: {
  max: 10,      // Increase from 5 to 10
  min: 2,
  acquire: 30000,
  idle: 10000
}
```

---

### Error: "getaddrinfo ENOTFOUND database" (in Docker)

**Cause:** Wrong hostname or container not connected

**Solution:**
```bash
# Use service name from docker-compose, not localhost
DATABASE_URL=postgresql://user:password@postgres:5432/cowork_hub
# ✅ 'postgres' = service name in docker-compose.yml
# ❌ Not 'localhost'
```

---

## Windows-Specific Issues

### PostgreSQL not starting after install

**Solution:**
```bash
# 1. Open Services (services.msc)
# 2. Find "postgresql-x64-15" (or similar version)
# 3. Right-click → Start
# 4. Verify by opening cmd and running:
psql -U postgres
```

### Path issues with psql command

**Solution:**
```bash
# Add PostgreSQL to PATH
# Control Panel → System → Environment Variables
# Add: C:\Program Files\PostgreSQL\15\bin
# Restart terminal and try:
psql -U postgres
```

---

## macOS-Specific Issues

### PostgreSQL fails to start with "address already in use"

**Solution:**
```bash
# Kill process using port 5432
lsof -ti:5432 | xargs kill -9

# Or unload/reload PostgreSQL
brew services stop postgresql@15
brew services start postgresql@15
```

### Permission denied on data directory

**Solution:**
```bash
# Fix permissions
sudo chown -R $(whoami) /usr/local/var/postgres
brew services restart postgresql@15
```

---

## Linux-Specific Issues

### PostgreSQL service won't start

**Solution:**
```bash
# Check status
sudo systemctl status postgresql

# Check logs
sudo journalctl -u postgresql -n 20

# Restart
sudo systemctl restart postgresql
```

### Connection refused as non-root

**Solution:**
```bash
# Fix socket permissions
sudo -u postgres createuser $USER
sudo -u postgres createdb $USER
# Then try connecting:
psql
```

---

## Debug Mode

### Enable SQL logging

**In config/db.js:**
```javascript
const sequelize = new Sequelize(process.env.DATABASE_URL, {
  logging: console.log  // ✅ Logs all SQL queries
  // Or disable in production:
  // logging: false
});
```

### Check what Sequelize is sending to PostgreSQL

```bash
# Terminal 1 - Start server with logging
NODE_ENV=development npm run dev

# Terminal 2 - Watch server logs for SQL queries
# Should see queries like:
# SELECT * FROM "users" WHERE "id" = '...' LIMIT 1
```

---

## Quick Fixes Checklist

- [ ] Is PostgreSQL running? `brew services list` or check Services
- [ ] Is database created? `psql -l | grep cowork_hub`
- [ ] Is .env file present? `cat backend/.env | head`
- [ ] Is DATABASE_URL correct? Can you connect? `psql $DATABASE_URL -c "SELECT 1"`
- [ ] Are dependencies installed? `npm list pg sequelize`
- [ ] Are models loaded? Server should say "Database models synchronized"
- [ ] Can you reach health endpoint? `curl http://localhost:5000/api/health`
- [ ] Can you register a user? Check response has accessToken
- [ ] Can you get data with token? `curl -H "Authorization: Bearer $TOKEN" http://localhost:5000/api/centers`

---

## Still Having Issues?

1. **Check:** `backend/MIGRATION_GUIDE.md` for setup instructions
2. **Review:** `backend/SEQUELIZE_CHEATSHEET.md` for query patterns
3. **Enable:** SQL logging in config/db.js to see exact queries
4. **Search:** PostgreSQL and Sequelize documentation
5. **Ask:** Include full error message, .env setup, and terminal output

---

**Last Updated:** 2024-12-05
**Version:** PostgreSQL + Sequelize Migration v1.0
