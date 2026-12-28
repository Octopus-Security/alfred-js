# alfred-js
Alfred rewritten in JS by AI

I used AI to convert the python bot to node js and to help integrate /commands

To use it make a .env file in the root directory

Make the contents as follows but replace (KEY) with the correct values

ALFRED_DISCORD_TOKEN=(KEY)
CLIENT_ID=(KEY)
FINNHUB_API_KEY=(KEY)

where token is equal to your bot token and clientId to your client id and finnhub api key is your key from finnhub which you'll need to generate on their site

I use a docker container to run the bot on a vps

Required variables are listed above; the code also reads `CAT_API_KEY` (the `/cat` command) and `ALFRED_ADMIN`
(the Discord user id allowed to run the admin commands `/status`, `/leaveserver` and `/deploycommands`). The bot
has no HTTP surface: it dials out to Discord and listens on nothing.

## Using it

Alfred is used inside Discord, in a server it has joined. Every command starts with a slash.

1. **See what it can do.**
    1. In a channel, type **/help**.
    2. Press Enter. It lists every command with a line about each.

2. **Get chips and play blackjack.**
    1. Type **/freechips** and press Enter. You get 1000 play chips once a day.
    2. Type **/blackjack play**, fill in **bet**, and press Enter.
    3. Type **/blackjack hit** for another card, or **/blackjack stand** to stop.

3. **Spin the roulette wheel.**
    1. Type **/roulette**.
    2. Fill in **bet**, then pick a **color** or type a **number** from 0 to 36.
    3. Press Enter.

4. **Buy pretend stocks or coins.**
    1. Type **/exchange-chips**, pick **Exchange Chips TO USD** under **direction**, fill in **amount**, and press Enter. One chip is one play dollar.
    2. Type **/price** with a ticker to see what it costs now.
    3. Type **/buy** with the ticker and the amount, and press Enter.
    4. Type **/portfolio** to see everything you hold.

5. **Have some fun.**
    1. Try **/8ball**, **/coin**, **/tarot**, **/rock**, **/cat**, **/pokedex** or **/time**.
    2. For quick tools, try **/convertbase**, **/hash** or **/geoip**.

The money is play money only. Nothing here buys anything real.

## Run it

```sh
npm install
ALFRED_DISCORD_TOKEN=... CLIENT_ID=... node discord-bot/deploy-commands.js   # register the slash commands (global)
npm start                                                                     # node discord-bot/index.js
npm test                                                                      # node --test test/*.test.js
```

The coin and stock commands keep balances in a SQLite file, `balances.db`, which the commands open at
`discord-bot/balances.db` (in the container, `/app/balances.db`, bind-mounted from the host in
`docker-compose.yml`). **Nothing in this repo creates its tables** (no `CREATE TABLE` anywhere); the file must
already hold `users`, `assets` and `portfolios` before the economy commands work. The tests need the
dependencies installed (the entrypoint test loads `index.js`, so it needs `discord.js`).

## Map

- `discord-bot/index.js`: entrypoint. Loads every `commands/*.js` and `events/*.js` by directory scan, prints the build stamp, logs in.
- `discord-bot/build.js`: the build stamp, a hash of the shipped files, printed at startup (`docker logs <container> | grep '\[alfred\] build'`). There is no endpoint to serve it from.
- `discord-bot/commands/`: one file per slash command; the file must export `data` (a `SlashCommandBuilder`) and `execute(interaction)`.
  - `commands/resources/`: JSON data for `/tarot` and `/rock`. `commands/images/`: pictures for `/8ball`, `/coin`, `/rock` and the tarot decks.
  - Economy commands (`blackjack`, `roulette`, `buy`, `portfolio`, `exchange-chips`, `freechips`, `adjustchips`) read and write `balances.db`; `buy` and `price` call Finnhub with `FINNHUB_API_KEY`.
  - Admin-only (checked against `ALFRED_ADMIN`): `status`, `leaveserver`, `deploycommands`.
- `discord-bot/events/`: `interactionCreate.js` (routes a slash command to its file, replies with an error message on a throw) and `ready.js` (logs the guilds it is in).
- `discord-bot/deploy-commands.js`: a one-off script that registers every command with Discord. Not loaded by the bot (it is outside `commands/`); `/deploycommands` does the same from inside Discord.
- `Dockerfile`, `docker-compose.yml`: the image copies only `discord-bot/`, strips npm, and runs `node index.js`. Every environment variable the code reads must be listed under `environment:` in the compose file.
- `test/`: `boots.test.js` (the entrypoint loads), `build-stamp.test.js`, `env-wiring.test.js` (compose passes every variable the code reads).
- Top-level `resources/` and `rocks/`: older copies of the data and images; the bot reads the ones under `discord-bot/commands/`, and the image does not contain them.

## Adding things

**A command.** Copy a small one (`discord-bot/commands/ping.js`) to `discord-bot/commands/<name>.js`, set
`.setName()` (it is the slash name and must be unique), write `execute`. Nothing else needs editing: `index.js`
loads it and `/help` lists it. Then register it with Discord: run `node discord-bot/deploy-commands.js` or have the
admin run `/deploycommands`. Proof: `test/boots.test.js` (the entrypoint still loads) and
`test/build-stamp.test.js` (a new command moves the build stamp).

**An event handler.** Add `discord-bot/events/<name>.js` exporting `name`, `execute` and optionally `once: true`.
It is picked up by the directory scan. A new event may need an extra gateway intent in `index.js` (only `Guilds`
is enabled now).

**An environment variable or API key.** Read it with `process.env.NAME` and add `- NAME` under `environment:` in
`docker-compose.yml`. A stack variable that the compose never lists is absent in the container.
`test/env-wiring.test.js` fails if you forget.

**A database column or table.** There is no migration step, so change the schema by hand on the existing
`balances.db`, additively (`ALTER TABLE ... ADD COLUMN`, nullable); never drop or recreate the file, it holds
people's balances.

**Data for `/tarot` or `/rock`.** Edit the JSON in `discord-bot/commands/resources/` and put the image in
`discord-bot/commands/images/<set>/`; the file name in the JSON must match. Only add pictures we drew or have a
licence for. Anything else goes behind `isOwner` in `discord-bot/owner-only.js` (proof: `test/owner-only.test.js`).
