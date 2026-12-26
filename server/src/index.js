import { env } from './config/env.js';
import { connectDb, disconnectDb } from './config/db.js';
import { createApp } from './app.js';
import { startEventIndexer } from './services/events.service.js';

// Start listening right away, so /api/health answers even while MongoDB is still connecting
// (it then reports db: "disconnected" instead of the API looking offline).
// HOST=127.0.0.1 in production keeps the API reachable only through nginx
const server = createApp().listen(env.port, env.host, () => {
  console.log(`API running on http://${env.host ?? 'localhost'}:${env.port}/api`);
});

// Keep trying to reach MongoDB, for example if it starts after the API.
async function connectWithRetry(delayMs = 5000) {
  try {
    await connectDb(env.mongodbUri);
    startEventIndexer();
  } catch (err) {
    console.error(`MongoDB connection failed (${err.message}). Retrying in ${delayMs / 1000}s…`);
    setTimeout(() => connectWithRetry(delayMs), delayMs);
  }
}
connectWithRetry();

async function shutdown() {
  server.close();
  await disconnectDb();
  process.exit(0);
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
