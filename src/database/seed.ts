import dataSource from './data-source';
import { runRbacSeeder } from './seeders/rbac.seeder';

async function seed() {
  try {
    await dataSource.initialize();
    await runRbacSeeder(dataSource);
    console.log('RBAC seeder completed.');
  } catch (err) {
    console.error('Seed failed:', err);
    process.exit(1);
  } finally {
    await dataSource.destroy();
  }
}

seed();
