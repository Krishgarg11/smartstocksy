import dns from 'node:dns';
import mongoose from 'mongoose';
import { env } from './env.js';

/**
 * Connects to MongoDB using the shared application configuration.
 * Prefers IPv4 to avoid dual-stack IPv6 mismatches against IPv4 Atlas allowlists,
 * and falls back to public DNS resolvers in non-production if local DNS refuses SRV queries.
 */
export async function connectDatabase() {
  if (!env.mongoUri) {
    throw new Error('Missing required environment variable: MONGODB_URI');
  }

  dns.setDefaultResultOrder('ipv4first');
  const options = { family: 4, serverSelectionTimeoutMS: 10000 };

  try {
    return await mongoose.connect(env.mongoUri, options);
  } catch (error) {
    const isSrvLookupFailure =
      error?.syscall === 'querySrv' ||
      error?.code === 'ECONNREFUSED' ||
      String(error?.message || '').includes('querySrv');

    if (isSrvLookupFailure && process.env.NODE_ENV !== 'production') {
      dns.setServers(['8.8.8.8', '1.1.1.1']);
      return await mongoose.connect(env.mongoUri, options);
    }

    throw error;
  }
}
