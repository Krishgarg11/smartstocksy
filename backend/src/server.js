import app from './app.js';
import { connectDatabase } from './config/db.js';
import { assertEnvironment, env } from './config/env.js';

assertEnvironment();
await connectDatabase();
app.listen(env.port, () => console.log(`SmartStocksy API listening on port ${env.port}`));
