import { DataSourceOptions } from 'typeorm';

/** Table where TypeORM stores which migrations have been run (same DB, dev/qa/prod). */
export const MIGRATIONS_TABLE_NAME = 'migrations';

export function typeOrmConfig(): DataSourceOptions {
  return {
    type: 'postgres',
    url: process.env.DATABASE_URL || 'postgresql://postgres:password@localhost:5432/talnt',
    entities: [__dirname + '/../**/*.entity{.ts,.js}'],
    migrations: [__dirname + '/../database/migrations/*{.ts,.js}'],
    migrationsTableName: MIGRATIONS_TABLE_NAME,
    synchronize: false,
    logging: process.env.NODE_ENV === 'development',
  };
}
