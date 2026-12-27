import { connectDatabase, disconnectDatabase } from '../config/db.js';
import { env } from '../config/env.js';
import { runSeed } from './seedData.js';

async function main() {
  if (env.isProd && process.env.ALLOW_PROD_SEED !== 'true') {
    console.error('❌ Refusing to seed demonstration data in production.');
    process.exit(1);
  }

  await connectDatabase();
  await runSeed();
  await disconnectDatabase();
}

main().catch((err) => {
  console.error('❌ Seed failed:', err);
  process.exit(1);
});
