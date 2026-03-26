/**
 * TypeORM DataSource for the CLI (migrations).
 *
 * Usage:
 *   npx typeorm -d src/database/data-source.ts migration:generate src/database/migrations/<Name>
 *   npx typeorm -d src/database/data-source.ts migration:run
 *   npx typeorm -d src/database/data-source.ts migration:revert
 *
 * The compiled version (dist/database/data-source.js) is used by the npm scripts in package.json.
 */

import 'reflect-metadata';
import * as dotenv from 'dotenv';
import { DataSource } from 'typeorm';

dotenv.config({ path: '.env' });

export const AppDataSource = new DataSource({
  type: 'postgres',
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432'),
  username: process.env.DB_USERNAME || 'postgres',
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME || 'socialai',

  // Entities — mirrors app.module.ts
  entities: [__dirname + '/../**/*.entity{.ts,.js}'],

  // Migrations
  migrations: [__dirname + '/migrations/*{.ts,.js}'],
  migrationsTableName: 'typeorm_migrations',

  // CLI always uses explicit migrations — never auto-sync
  synchronize: false,
  logging: process.env.NODE_ENV === 'development',
});
