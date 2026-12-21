# Marriage Nepal 10.23

Install from https://marriage-nepal-mobile-7b42.familiarspice64.chatgpt.site/ using Install app. Solo practice works offline once the app shows Offline ready. The downloadable solo HTML uses the V10.22 practice engine.

Play online with two to five people. Create a room with a nickname, share the code with trusted friends and wait for all players before dealing. Reopen the same browser and use Join room with the same code to resume. Another browser has a separate seat. The host deals subsequent rounds. Chat retains the last 25 messages. Rooms expire after 24 hours without a change and are purged when the next room is created. There are no real-money transactions or transferable balances.

Run node build.mjs and node test.mjs with Node 24. The server entry point is dist/server/index.js. Deploy as a Worker with a D1 binding named DB and apply drizzle/0000_rooms.sql once. The single HTML practice game is not the multiplayer server. Keep the database private. The room code grants guest access to the table before dealing. No directory of rooms or user accounts is exposed.
