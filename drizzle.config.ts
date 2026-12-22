import { existsSync } from "node:fs";
import { defineConfig } from "drizzle-kit";
import { migrationConfig } from "./app/_lib/pg-config";

// O Next carrega o .env sozinho; o drizzle-kit não. Um DATABASE_URL já definido (pnpm test:migrate) vale mais que o do arquivo.
if (existsSync(".env")) process.loadEnvFile(".env");

export default defineConfig({
  dialect: "postgresql",
  schema: "./app/_lib/db-schema.ts",
  out: "./drizzle",
  casing: "snake_case",
  dbCredentials: migrationConfig(process.env.DATABASE_URL),
});
