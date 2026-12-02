import { readFile } from "node:fs/promises";
import mysql from "mysql2/promise";

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error("DATABASE_URL is required. Set it in .env before running db:setup.");
}

const connection = await mysql.createConnection(databaseUrl);
try {
  const [databaseRows] = await connection.query("SELECT DATABASE() AS name");
  if (!databaseRows[0]?.name) {
    throw new Error("DATABASE_URL must include the name of an existing database.");
  }

  const schema = await readFile(new URL("./schema.sql", import.meta.url), "utf8");
  const statements = schema
    .split(";")
    .map((statement) => statement.trim())
    .filter(Boolean);

  for (const statement of statements) {
    await connection.query(statement);
  }

  console.log(`Applied ${statements.length} idempotent table definitions to the configured database.`);
} finally {
  await connection.end();
}
