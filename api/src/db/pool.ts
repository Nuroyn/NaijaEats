import { env } from "../config/env";

import { Pool } from "pg";

export const dbPool = new Pool({
  connectionString: env.databaseUrl,
});
