import { DataSource } from 'typeorm';
import * as dotenv from 'dotenv';
import * as path from 'path';
import { seedNationalAirports } from './airports-national.seed';
import { seedInternationalAirports } from './airports-international.seed';
import { seedDestinationGroups } from './destination-groups.seed';
import { seedAppSettings } from './app-settings.seed';

dotenv.config({ path: path.resolve(process.cwd(), '../../.env') });

const dataSource = new DataSource({
  type: 'postgres',
  host: process.env.DB_HOST,
  port: parseInt(process.env.DB_PORT || '5432', 10),
  username: process.env.DB_USER,
  password: process.env.DB_PASS,
  database: process.env.DB_NAME,
  entities: [path.resolve(__dirname, '../../**/*.entity{.ts,.js}')],
  synchronize: false,
});

async function run() {
  await dataSource.initialize();
  console.log('Connected to database. Running seeds...\n');

  await seedNationalAirports(dataSource);
  await seedInternationalAirports(dataSource);
  await seedDestinationGroups(dataSource);
  await seedAppSettings(dataSource);

  console.log('\nAll seeds completed!');
  await dataSource.destroy();
}

run().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
