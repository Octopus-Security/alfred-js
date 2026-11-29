'use strict';

// Single place the balances database is opened. Every command used to open it
// itself and nothing created the tables, so a fresh balances.db failed on the
// first query. The schema below is additive only: CREATE TABLE IF NOT EXISTS,
// never DROP or ALTER, so an existing database is left exactly as it is.
//
// Column types are inferred from how the commands read and write them.

const path = require('node:path');

const DEFAULT_FILE = path.join(__dirname, 'balances.db');

const SCHEMA = [
    `CREATE TABLE IF NOT EXISTS users (
        user_id TEXT PRIMARY KEY,
        usd_balance REAL NOT NULL DEFAULT 0,
        chip_balance INTEGER NOT NULL DEFAULT 0,
        last_claim_date TEXT,
        blackjack_game TEXT
    )`,
    `CREATE TABLE IF NOT EXISTS assets (
        asset_id INTEGER PRIMARY KEY AUTOINCREMENT,
        ticker TEXT NOT NULL UNIQUE,
        type TEXT NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS portfolios (
        user_id TEXT NOT NULL,
        asset_id INTEGER NOT NULL,
        amount REAL NOT NULL DEFAULT 0,
        PRIMARY KEY (user_id, asset_id)
    )`,
];

async function ensureSchema(db) {
    for (const sql of SCHEMA) await db.exec(sql);
}

async function openDb(filename = DEFAULT_FILE) {
    // Required lazily so the schema can be inspected without the native driver.
    const { open } = require('sqlite');
    const sqlite3 = require('sqlite3');
    const db = await open({ filename, driver: sqlite3.Database });
    try {
        await db.run('PRAGMA busy_timeout = 5000'); // wait for a competing writer instead of failing with SQLITE_BUSY (single-file mount, so no WAL)
        await ensureSchema(db);
    } catch (err) {
        await db.close();
        throw err;
    }
    return db;
}

module.exports = { openDb, ensureSchema, SCHEMA, DEFAULT_FILE };
