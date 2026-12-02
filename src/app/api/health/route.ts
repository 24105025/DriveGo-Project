import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import type { RowDataPacket } from "mysql2";

const REQUIRED_TABLES = [
  "profiles",
  "organizations",
  "drives",
  "drive_items",
  "updates",
  "saved_drives",
  "follows",
  "drive_votes",
  "sessions",
  "password_resets",
];

export async function GET() {
  if (!process.env.DATABASE_URL || !process.env.BLOB_READ_WRITE_TOKEN) {
    return NextResponse.json({ status: "not_ready" }, { status: 503 });
  }

  try {
    const tables = await query<(RowDataPacket & { table_name: string })[]>(
      "SELECT TABLE_NAME AS table_name FROM information_schema.tables WHERE table_schema = DATABASE()"
    );
    const existingTables = new Set(tables.map((table) => table.table_name));
    if (REQUIRED_TABLES.some((table) => !existingTables.has(table))) {
      return NextResponse.json({ status: "not_ready" }, { status: 503 });
    }

    return NextResponse.json({ status: "ok" });
  } catch {
    return NextResponse.json({ status: "not_ready" }, { status: 503 });
  }
}
