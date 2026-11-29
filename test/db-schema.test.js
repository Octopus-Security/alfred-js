'use strict';

// A fresh database opened through the bot's own code path gets its tables.
// Needs the runtime deps (sqlite, sqlite3), same as the bot itself.

const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { openDb, SCHEMA } = require('../discord-bot/db');

test('openDb creates the tables on a fresh database and is idempotent', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'alfred-db-'));
    const file = path.join(dir, 'balances.db');
    try {
        let db = await openDb(file);
        const names = async () => (await db.all("SELECT name FROM sqlite_master WHERE type='table'")).map(r => r.name);
        for (const t of ['users', 'assets', 'portfolios']) assert.ok((await names()).includes(t), `${t} exists`);

        // The statements the commands run must work against it.
        await db.run('INSERT INTO users (user_id) VALUES (?)', ['u1']);
        await db.run('INSERT INTO assets (ticker, type) VALUES (?, ?)', ['AAPL', 'STOCK']);
        const asset = await db.get('SELECT asset_id, type FROM assets WHERE ticker = ?', ['AAPL']);
        const upsert = `INSERT INTO portfolios (user_id, asset_id, amount) VALUES (?, ?, ?)
            ON CONFLICT(user_id, asset_id) DO UPDATE SET amount = amount + excluded.amount`;
        await db.run(upsert, ['u1', asset.asset_id, 1.5]);
        await db.run(upsert, ['u1', asset.asset_id, 1]);
        assert.strictEqual((await db.get('SELECT amount FROM portfolios WHERE user_id = ?', ['u1'])).amount, 2.5);
        await db.close();

        // Re-opening keeps existing data.
        db = await openDb(file);
        assert.strictEqual((await db.all('SELECT * FROM users')).length, 1);
        await db.close();
    } finally {
        fs.rmSync(dir, { recursive: true, force: true });
    }
});

test('schema is additive only', () => {
    for (const sql of SCHEMA) assert.match(sql, /^CREATE TABLE IF NOT EXISTS/);
});
