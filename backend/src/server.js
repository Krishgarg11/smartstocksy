import mongoose from 'mongoose';
import app from './app.js';
import { assertEnvironment, env } from './config/env.js';

assertEnvironment();
await mongoose.connect(env.mongoUri);
app.listen(env.port, () => console.log(`SmartStocksy API listening on port ${env.port}`));
