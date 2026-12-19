'use strict';
/**
 * The coin pictures are Pokemon artwork, so only the bot's owner (ALFRED_ADMIN) is sent them.
 * The tarot decks and rock pictures go to everyone: the owner's decision, 2026-12-19.
 */
const isOwner = interaction => !!process.env.ALFRED_ADMIN && interaction.user.id === process.env.ALFRED_ADMIN;

module.exports = { isOwner };
