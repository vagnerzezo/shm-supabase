import assert from "node:assert/strict";
import { test } from "node:test";
import { getTableConfig, PgTable } from "drizzle-orm/pg-core";
import * as schema from "../app/_lib/db-schema";
import { databaseId, migrationConfig, pgConfig } from "../app/_lib/pg-config";

const POOLER = "postgresql://postgres.abc123:s%40nha@aws-0-sa-east-1.pooler.supabase.com:6543/postgres";

test("Supabase: sempre com TLS e certificado conferido", () => {
  for (const url of [POOLER, `${POOLER}?sslmode=disable`, "postgresql://postgres:x@db.abc123.supabase.co:5432/postgres"]) {
    const { ssl } = pgConfig(url);
    assert.ok(ssl && ssl.rejectUnauthorized && ssl.ca.includes("BEGIN CERTIFICATE"));
  }
  assert.equal(pgConfig(POOLER).password, "s@nha");
  assert.equal(pgConfig("postgresql://postgres:x@localhost:54329/shm_teste").ssl, false);
  assert.throws(() => pgConfig(undefined), /DATABASE_URL/);
});

test("migrações usam a porta de sessão do pooler", () => {
  assert.equal(migrationConfig(POOLER).port, 5432);
  assert.equal(migrationConfig("postgresql://postgres:x@localhost:54329/shm_teste").port, 54329);
});

test("projetos diferentes no mesmo pooler são bancos diferentes; pooler e direta do mesmo projeto, o mesmo", () => {
  assert.notEqual(databaseId(POOLER), databaseId(POOLER.replace("abc123", "outro9")));
  assert.equal(databaseId(POOLER), databaseId("postgresql://postgres:x@db.abc123.supabase.co:5432/postgres"));
});

test("toda tabela tem RLS ligado (a API pública do Supabase não lê nada)", () => {
  const tables = Object.values(schema).filter((v) => v instanceof PgTable);
  assert.ok(tables.length >= 15);
  assert.deepEqual(tables.filter((t) => !getTableConfig(t).enableRLS).map((t) => getTableConfig(t).name), []);
});
