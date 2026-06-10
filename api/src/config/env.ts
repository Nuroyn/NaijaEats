import dotenv from "dotenv";

dotenv.config();

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

export const env = {
  nodeEnv: requireEnv("NODE_ENV"),
  port: Number(process.env.PORT ?? "4000"),
  databaseUrl: requireEnv("DATABASE_URL"),
  authTokenSecret: requireEnv("AUTH_TOKEN_SECRET"),
} as const;
