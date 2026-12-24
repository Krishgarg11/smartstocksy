import readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';
import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { ensureAdminUser } from '../utils/adminSetup.js';

async function resolveAdminInput() {
  let email = process.env.ADMIN_EMAIL;
  let password = process.env.ADMIN_PASSWORD;
  let name = process.env.ADMIN_NAME || 'Admin';

  if ((!email || !password) && input.isTTY) {
    const rl = readline.createInterface({ input, output });
    try {
      if (!process.env.ADMIN_NAME) {
        const enteredName = (await rl.question('Admin name (default: Admin): ')).trim();
        if (enteredName) name = enteredName;
      }
      if (!email) {
        email = (await rl.question('Admin email: ')).trim();
      }
      if (!password) {
        password = await rl.question('Admin password (min 8 chars): ');
      }
    } finally {
      rl.close();
    }
  }

  if (!email || !password) {
    throw new Error('Set ADMIN_EMAIL and ADMIN_PASSWORD environment variables or run interactively in a terminal.');
  }

  return { name, email, password };
}

async function main() {
  if (!env.mongoUri) {
    throw new Error('Missing required environment variable: MONGODB_URI');
  }

  const credentials = await resolveAdminInput();
  await mongoose.connect(env.mongoUri);

  try {
    const result = await ensureAdminUser(credentials);
    if (result.status === 'created') {
      console.log(`Admin account created for ${result.user.email}`);
    } else if (result.status === 'promoted') {
      console.log(`Existing account promoted to admin for ${result.user.email}`);
    } else {
      console.log(`Admin account already exists for ${result.user.email} (no changes made)`);
    }
  } finally {
    await mongoose.disconnect();
  }
}

main().catch((error) => {
  console.error(`Admin setup failed: ${error.message}`);
  process.exit(1);
});
