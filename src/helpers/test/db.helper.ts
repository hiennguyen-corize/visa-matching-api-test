import { DataSource } from 'typeorm';

export async function clearDatabase(
  dataSource: DataSource,
  tables: string[],
): Promise<void> {
  if (!tables || tables.length === 0) {
    return;
  }

  for (const table of tables) {
    try {
      await dataSource.query(`TRUNCATE TABLE "${table}" CASCADE`);
    } catch (error) {
      throw new Error(`Failed to clear table ${table}: ${error.message}`);
    }
  }
}
