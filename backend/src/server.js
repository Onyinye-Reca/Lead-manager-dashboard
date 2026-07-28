import 'dotenv/config';
import { createApp } from './app.js';
import { connectDatabase, disconnectDatabase } from './config/db.js';

const PORT = process.env.PORT || 4000;

async function start() {
  await connectDatabase(process.env.MONGODB_URI);
  console.log('Connected to MongoDB');

  const server = createApp().listen(PORT, () => {
    console.log(`API listening on http://localhost:${PORT}`);
  });

  // Close the DB connection cleanly so Mongo does not leak sockets on restart.
  for (const signal of ['SIGINT', 'SIGTERM']) {
    process.on(signal, () => {
      server.close(async () => {
        await disconnectDatabase();
        process.exit(0);
      });
    });
  }
}

start().catch((error) => {
  console.error('Failed to start server:', error.message);
  process.exit(1);
});
