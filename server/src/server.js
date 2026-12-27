import { connectDatabase, disconnectDatabase } from './config/db.js';
import { env } from './config/env.js';
import { createApp } from './app.js';
import { Category } from './models/index.js';
import { runSeed } from './seeds/seedData.js';

let server;

async function start() {
  try {
    await connectDatabase();

    // Auto-seed ONLY when using ephemeral dev in-memory database and collection is empty
    if (env.USE_MEMORY_DB && env.isDev) {
      const count = await Category.countDocuments();
      if (count === 0) {
        console.log('🌱 In-memory dev DB is empty — seeding Paint & Power demo catalog...');
        await runSeed();
      }
    }

    const app = createApp();
    server = app.listen(env.PORT, () => {
      console.log(`🚀 Paint & Power API running at http://localhost:${env.PORT}`);
      console.log(`   Health: http://localhost:${env.PORT}/api/v1/health`);
      console.log(`   Mode:   ${env.NODE_ENV}`);
    });
  } catch (err) {
    console.error('❌ Failed to start server:', err);
    process.exit(1);
  }
}

async function shutdown(signal) {
  console.log(`\n${signal} received. Shutting down gracefully...`);
  if (server) {
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
  } else {
    await disconnectDatabase();
    process.exit(0);
  }
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

start();
