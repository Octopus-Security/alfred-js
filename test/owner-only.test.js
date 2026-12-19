'use strict';
// The Pokemon coin pictures go to the bot owner only (discord-bot/owner-only.js).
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

test('tarot and rock: everyone gets the pictures, from any deck', { skip }, async () => {
  for (const deck of [1, 2, 3]) assert.equal(files(await run('tarot', 'ann', { count: 2, deck })).length, 2);
  assert.equal(files(await run('rock', 'ann')).length, 1);
});

test('coin: the result in words for everyone, the pictures for the owner only', { skip }, async () => {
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
