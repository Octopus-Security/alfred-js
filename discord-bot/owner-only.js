'use strict';
/**
 * Pictures and text we cannot show a licence for (owner, 2026-12-19): tarot decks 1 and 2, the rock
 * photos and descriptions, and the coin pictures. Only the bot's owner (ALFRED_ADMIN) is sent them.
 * Deck 3 is the 1909 Rider-Waite deck, whose copyright has run out in the United States.
 */
const isOwner = interaction => !!process.env.ALFRED_ADMIN && interaction.user.id === process.env.ALFRED_ADMIN;
const FREE_DECK = 3;

module.exports = { isOwner, FREE_DECK };
