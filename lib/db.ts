import mongoose from "mongoose";

const cache = globalThis as typeof globalThis & { mongoPromise?: Promise<typeof mongoose> };

export async function connectDB() {
  const MONGODB_URI = process.env.MONGODB_URI;
  if (!MONGODB_URI) throw new Error("MONGODB_URI not defined");
  cache.mongoPromise ??= mongoose.connect(MONGODB_URI, {
    bufferCommands: false, serverSelectionTimeoutMS: 5000,
  }).catch(error => {
    delete cache.mongoPromise;
    throw error;
  });
  return cache.mongoPromise;
}
