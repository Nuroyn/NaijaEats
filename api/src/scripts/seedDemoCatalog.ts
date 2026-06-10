import { readFile } from "fs/promises";
import path from "path";

import { dbPool } from "../db/pool";

async function seedDemoCatalog() {
  const schemaPath = path.resolve(process.cwd(), "sql", "naijaeats_schema.sql");
  const seedPath = path.resolve(process.cwd(), "sql", "demo_catalog_seed.sql");
  const [schema, seed] = await Promise.all([
    readFile(schemaPath, "utf8"),
    readFile(seedPath, "utf8"),
  ]);

  await dbPool.query(schema);
  await dbPool.query(seed);

  const countResult = await dbPool.query<{ restaurants: string; meals: string }>(`
    SELECT
      (SELECT COUNT(*) FROM vendors WHERE id::text LIKE '10000000-0000-4000-8000-%') AS restaurants,
      (SELECT COUNT(*) FROM menu_items WHERE id::text LIKE '20000000-0000-4000-8000-%') AS meals
  `);

  const totals = countResult.rows[0];
  // eslint-disable-next-line no-console
  console.log(`Seeded ${totals.restaurants} demo restaurants and ${totals.meals} demo meals.`);
}

seedDemoCatalog()
  .catch((error: unknown) => {
    // eslint-disable-next-line no-console
    console.error("Unable to seed demo catalogue.", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await dbPool.end();
  });
