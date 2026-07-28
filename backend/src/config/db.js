import mongoose from 'mongoose';

/**
 * Opens the shared Mongoose connection. Callers should await this before
 * starting the HTTP server so the app never serves traffic without a database.
 */
export async function connectDatabase(uri) {
  if (!uri) {
    throw new Error('MONGODB_URI is not set. Copy .env.example to .env and fill it in.');
  }

  mongoose.set('strictQuery', true);

  // Fail fast instead of buffering queries for 30s when Mongo is unreachable.
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });

  return mongoose.connection;
}

export async function disconnectDatabase() {
  await mongoose.connection.close();
}
