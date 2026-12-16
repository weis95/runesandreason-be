import { randomUUID } from 'node:crypto';
import { CourseStore } from '../src/course/course.store.js';
import { Database, migrate } from '../src/database/database.js';

// Only this loopback service, never DATABASE_URL or an existing schema.
export async function testDatabase(): Promise<Database> {
  const schema = 'test_' + randomUUID().replaceAll('-', '');
  class IsolatedDatabase extends Database {
    override async close() {
      try {
        await this.exec('DROP SCHEMA ' + schema + ' CASCADE');
      } finally {
        await super.close();
      }
    }
  }
  const db = new IsolatedDatabase(
    { DATABASE_URL: 'postgresql://rune:local-only@127.0.0.1:55432/rune' },
    schema,
  );
  await db.exec('CREATE SCHEMA ' + schema);
  try {
    await migrate(db);
    return db;
  } catch (error) {
    await db.close();
    throw error;
  }
}

export async function testStore() {
  return new CourseStore(await testDatabase());
}
