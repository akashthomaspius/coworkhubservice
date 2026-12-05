# Database Migrations Guide

## Overview

The backend now uses **Sequelize CLI** for database migrations, providing version control and reproducibility for schema changes.

## Setup

### 1. Install dependencies
```bash
cd backend
npm install
```

This installs `sequelize-cli` as a dev dependency.

### 2. Configure environment
Create `.env` file with:
```env
DATABASE_URL=postgresql://user:password@localhost:5432/cowork_hub
DB_USER=postgres
DB_PASSWORD=password
DB_HOST=localhost
DB_PORT=5432
DB_NAME=cowork_hub
NODE_ENV=development
```

## Available Commands

### Initialize Database
```bash
npm run db:init
```
- Creates PostgreSQL database if it doesn't exist
- Sets up migrations tracking table
- Verifies connection
- **Run this first on new machines**

### Run Migrations
```bash
npm run db:migrate
```
- Applies all pending migrations to database
- Creates tables and indexes
- Tracks applied migrations in `SequelizeMeta` table

### Undo Last Migration
```bash
npm run db:migrate:undo
```
- Reverts the last applied migration
- Useful for development/testing

### Undo All Migrations
```bash
npm run db:migrate:undo:all
```
- Reverts all migrations
- Drops all tables
- **Use with caution!**

## Workflow

### New Developer Setup
```bash
# 1. Clone repo and navigate to backend
cd backend

# 2. Install dependencies
npm install

# 3. Create .env file
cp .env.example .env
# Edit .env with your database credentials

# 4. Initialize database
npm run db:init

# 5. Run migrations
npm run db:migrate

# 6. (Optional) Seed sample data
npx sequelize-cli db:seed:all

# 7. Start development
npm run dev
```

### Creating a New Migration

If you need to modify the schema (add/remove columns, create new tables):

```bash
npx sequelize-cli migration:generate --name add-new-field
```

This creates a new file in `migrations/` with up/down methods. Example:

```javascript
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('centers', 'newField', {
      type: Sequelize.STRING,
      allowNull: true
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.removeColumn('centers', 'newField');
  }
};
```

Then run:
```bash
npm run db:migrate
```

### Creating a New Seeder

To add initial/sample data:

```bash
npx sequelize-cli seed:generate --name sample-data
```

Then populate the seeder file and run:
```bash
npx sequelize-cli db:seed:all
```

## Migration Files

### Initial Migration
**Location:** `migrations/20231201000000-initial-schema.js`

Creates:
- `users` table with UUID primary key, auth fields, and refresh token JSON array
- `centers` table with amenities JSON support
- `clients` table with center foreign key
- `seats` table with dual foreign keys (center, client)
- `bookings` table with date range and status
- `expenses` table with category enum
- `notifications` table with JSON metadata
- `user_centers` join table for many-to-many relationship
- Indexes on frequently queried fields

### Sample Data Seeder
**Location:** `seeders/20231201000001-sample-data.js`

Provides:
- 1 admin user (email: admin@coworkhub.com)
- 1 sample center
- 3 sample clients
- 5 sample seats
- 1 booking
- 2 expenses
- 1 notification

## Configuration Files

### `.sequelizerc`
Routes migration, model, and seeder directories:
```javascript
{
  'config': 'config/sequelize-config.js',
  'models-path': 'models',
  'seeders-path': 'seeders',
  'migrations-path': 'migrations'
}
```

### `config/sequelize-config.js`
Database connection settings for different environments:
- **development**: Local PostgreSQL instance
- **test**: Test database
- **production**: Production database

## Troubleshooting

### Database already exists
If you get "database already exists" error when running `npm run db:init`:
```bash
npm run db:migrate
```
Just run migrations—the script will handle existing databases.

### Migrations not applying
If migrations aren't running, check:

1. **DATABASE_URL is set:**
   ```bash
   echo $env:DATABASE_URL  # Windows PowerShell
   echo $DATABASE_URL      # Mac/Linux
   ```

2. **PostgreSQL is running:**
   ```bash
   psql -U postgres -c "SELECT version();"
   ```

3. **Credentials are correct:**
   - Username
   - Password
   - Host and port
   - Database name

### Fixing failed migrations
If a migration fails partway through:

1. Undo it:
   ```bash
   npm run db:migrate:undo
   ```

2. Fix the migration file

3. Re-run:
   ```bash
   npm run db:migrate
   ```

### Resetting database (development only)
```bash
# Undo all migrations
npm run db:migrate:undo:all

# Reinitialize
npm run db:init

# Rerun migrations
npm run db:migrate

# Seed data
npx sequelize-cli db:seed:all
```

## Best Practices

1. **Always version control migrations** - Commit migration files to git
2. **Test migrations locally first** - Verify up/down work correctly
3. **Use descriptive names** - `add-user-email-field` not `update1`
4. **Never modify old migrations** - Create new ones instead
5. **Keep migrations focused** - One logical change per migration
6. **Test rollback** - Ensure down() method works
7. **Document changes** - Add comments for complex migrations

## Production Deployment

For production, follow this workflow:

```bash
# 1. Pull latest code
git pull origin main

# 2. Install dependencies
npm install

# 3. Run migrations
npm run db:migrate

# 4. Verify deployment
curl https://your-api.com/api/health

# 5. Monitor logs
tail -f logs/application.log
```

## Related Files

- Sequelize models: `models/`
- Database config: `config/db.js` and `config/sequelize-config.js`
- Database init script: `scripts/init-db.js`
- Routes using models: `routes/`

## Support

For more details:
- [Sequelize CLI Documentation](https://sequelize.org/master/manual/migrations.html)
- [PostgreSQL Documentation](https://www.postgresql.org/docs/)
- See `TROUBLESHOOTING.md` for common issues
