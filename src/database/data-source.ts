import { config } from 'dotenv';
import { resolve } from 'path';
import { DataSource } from 'typeorm';
import { typeOrmConfig } from '../config/typeorm.config';

// Load env so migrations use DATABASE_URL (and other vars) for dev/qa/prod
const root = resolve(__dirname, '../..');
config({ path: resolve(root, '.env') });
const nodeEnv = process.env.NODE_ENV;
if (nodeEnv) {
  config({ path: resolve(root, `.env.${nodeEnv}`), override: true });
}

export default new DataSource(typeOrmConfig());
