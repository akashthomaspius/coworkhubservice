#!/usr/bin/env node

/**
 * Database Initialization Script
 * 
 * This script:
 * 1. Creates the PostgreSQL database if it doesn't exist
 * 2. Runs all pending migrations
 * 3. Verifies the connection
 * 
 * Usage:
 *   npm run db:init
 *   
 * Note: Requires DB_* variables in .env file
 */

require('dotenv').config();
const { Pool } = require('pg');

// Build connection string from individual variables
const dbUser = process.env.DB_USER || 'postgres';
const dbPassword = process.env.DB_PASSWORD || 'postgres';
const dbHost = process.env.DB_HOST || 'localhost';
const dbPort = process.env.DB_PORT || 5432;
const dbName = process.env.DB_NAME || 'cowork_hub';

const DEFAULT_DB = 'postgres';

async function initializeDatabase() {
  // Verify required variables
  if (!dbUser || !dbHost || !dbName) {
    console.error('❌ Missing required database configuration:');
    console.error('   Required: DB_USER, DB_HOST, DB_NAME');
    console.error('   Optional: DB_PASSWORD, DB_PORT (defaults: postgres, 5432)');
    process.exit(1);
  }

  const adminPoolConfig = {
    user: dbUser,
    password: dbPassword,
    host: dbHost,
    port: dbPort,
    database: DEFAULT_DB
  };

  const appPoolConfig = {
    user: dbUser,
    password: dbPassword,
    host: dbHost,
    port: dbPort,
    database: dbName
  };

  const adminPool = new Pool(adminPoolConfig);
  const appPool = new Pool(appPoolConfig);

  try {
    console.log('🔧 Initializing database...\n');

    // Step 1: Check if database exists
    console.log(`1️⃣  Checking if database "${dbName}" exists...`);
    const checkResult = await adminPool.query(
      `SELECT 1 FROM pg_database WHERE datname = $1`,
      [dbName]
    );

    if (checkResult.rows.length === 0) {
      console.log(`   ℹ️  Database does not exist, creating...`);
      await adminPool.query(`CREATE DATABASE "${dbName}"`);
      console.log(`   ✅ Database "${dbName}" created\n`);
    } else {
      console.log(`   ✅ Database "${dbName}" already exists\n`);
    }

    // Step 2: Close admin pool and connect to app database
    await adminPool.end();

    // Step 3: Verify connection to new database
    console.log(`2️⃣  Verifying connection to database...`);
    await appPool.query('SELECT NOW()');
    console.log(`   ✅ Successfully connected to "${dbName}"\n`);

    // Step 4: Create SequelizeMeta table if it doesn't exist
    console.log(`3️⃣  Checking migrations table...`);
    await appPool.query(`
      CREATE TABLE IF NOT EXISTS "SequelizeMeta" (
        name VARCHAR(255) PRIMARY KEY
      );
    `);
    console.log(`   ✅ Migrations table ready\n`);

    // Step 5: Check for existing migrations
    const result = await appPool.query(`
      SELECT COUNT(*) as count FROM "SequelizeMeta"
    `);
    const migrationCount = result.rows[0].count;

    if (migrationCount > 0) {
      console.log(`4️⃣  Found ${migrationCount} existing migration(s)`);
      console.log(`   ℹ️  Run 'npm run db:migrate' to apply pending migrations\n`);
    } else {
      console.log(`4️⃣  No migrations applied yet`);
      console.log(`   ℹ️  Run 'npm run db:migrate' to create tables\n`);
    }

    console.log('✅ Database initialization complete!\n');
    console.log('📝 Next steps:');
    console.log('   1. Run: npm run db:migrate');
    console.log('   2. Run: npm run dev');
    console.log('   3. Check: curl http://localhost:5000/api/health\n');

  } catch (error) {
    console.error(`❌ Database initialization failed:\n   ${error.message}\n`);
    process.exit(1);
  } finally {
    await appPool.end();
  }
}

initializeDatabase();

