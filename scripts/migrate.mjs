import { databaseConfig } from '../src/config/env.ts';
import { Database, migrate } from '../src/database/database.ts';

const database = new Database(databaseConfig());
try {
  await migrate(database);
} finally {
  await database.close();
}
