'use strict';
// Pictures without a licence go to the bot owner only (discord-bot/owner-only.js).
const { test } = require('node:test');
const assert = require('node:assert');

let have = true;
try { require.resolve('discord.js'); } catch { have = false; }
const skip = have ? false : 'discord.js is not installed here';
process.env.ALFRED_ADMIN = 'boss';

async function run(name, id, opts = {}) {
  const sent = [];
  const reply = async m => { sent.push(m); };
  await require(`../discord-bot/commands/${name}`).execute({
    user: { id }, reply, followUp: reply,
    options: { getInteger: k => opts[k] ?? null, getString: () => null, getSubcommand: () => 'random' },
  });
  return sent;
}
const files = sent => sent.flatMap(m => (m.files || []).map(f => f.attachment));

test('tarot: everyone gets the 1909 deck; decks 1 and 2 are for the owner', { skip }, async () => {
  for (const o of [{ count: 2 }, { count: 2, deck: 3 }]) {
    const f = files(await run('tarot', 'ann', o));
    assert.equal(f.length, 2);
    assert.ok(f.every(p => p.includes('tarot_deck3')));
  }
  for (const deck of [1, 2]) {
    assert.deepEqual(files(await run('tarot', 'ann', { count: 1, deck })), []);
    assert.equal(files(await run('tarot', 'boss', { count: 1, deck })).length, 1);
  }
});

test('rock and coin: no pictures for anyone but the owner; the coin still answers', { skip }, async () => {
  assert.deepEqual(files(await run('rock', 'ann')), []);
  assert.equal(files(await run('rock', 'boss')).length, 1);
  const c = await run('coin', 'ann', { count: 3 });
  assert.deepEqual(files(c), []);
  assert.match(c[0].embeds[0].description, /^(Heads|Tails)(\n(Heads|Tails)){2}$/);
  assert.equal(files(await run('coin', 'boss', { count: 1 })).length, 1);
});

test('with no owner set, nobody counts as the owner', { skip }, () => {
  const { isOwner } = require('../discord-bot/owner-only');
  delete process.env.ALFRED_ADMIN;
  assert.equal(isOwner({ user: { id: undefined } }), false);
  process.env.ALFRED_ADMIN = 'boss';
});
