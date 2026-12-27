import mongoose from 'mongoose';
import { env } from './env.js';

let memoryReplSet = null;
let supportsTransactions = false;

export function dbSupportsTransactions() {
  return supportsTransactions;
}

export async function connectDatabase(customUri) {
  mongoose.set('strictQuery', true);

  let uri = customUri || env.MONGODB_URI;

  if (!customUri && env.USE_MEMORY_DB && !env.isProd) {
    const { MongoMemoryReplSet } = await import('mongodb-memory-server');
    memoryReplSet = await MongoMemoryReplSet.create({
      replSet: { count: 1, storageEngine: 'wiredTiger' },
    });
    uri = memoryReplSet.getUri('paint_and_power');
    console.warn(
      '⚠️  Using in-memory MongoDB replica set (development only). Data resets when server stops.'
    );
  }

  await mongoose.connect(uri, {
    autoIndex: !env.isProd,
    serverSelectionTimeoutMS: 10000,
  });

  try {
    const admin = mongoose.connection.db.admin();
    const hello = await admin.command({ hello: 1 });
    supportsTransactions = Boolean(hello.setName || hello.msg === 'isdbgrid');
  } catch {
    supportsTransactions = false;
  }

  console.log(
    `✅ MongoDB connected (${mongoose.connection.name}) | transactions: ${supportsTransactions ? 'enabled' : 'disabled'}`
  );
  return mongoose.connection;
}

export async function disconnectDatabase() {
  await mongoose.disconnect();
  if (memoryReplSet) {
    await memoryReplSet.stop();
    memoryReplSet = null;
  }
}

export async function runInTransaction(fn) {
  if (!supportsTransactions) {
    return fn(null);
  }
  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => {
      result = await fn(session);
    });
    return result;
  } finally {
    await session.endSession();
  }
}
