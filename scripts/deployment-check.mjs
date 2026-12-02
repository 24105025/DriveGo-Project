import mysql from "mysql2/promise";
import nodemailer from "nodemailer";
import { list } from "@vercel/blob";

const requiredTables = [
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

const missingEnvironment = ["DATABASE_URL", "BLOB_READ_WRITE_TOKEN"].filter(
  (key) => !process.env[key]
);
if (missingEnvironment.length) {
  console.error(`Missing required deployment settings: ${missingEnvironment.join(", ")}`);
  process.exitCode = 1;
} else {
  try {
    const connection = await mysql.createConnection(process.env.DATABASE_URL);
    try {
      const [rows] = await connection.query(
        "SELECT TABLE_NAME AS tableName FROM information_schema.tables WHERE table_schema = DATABASE()"
      );
      const existingTables = new Set(rows.map((row) => row.tableName));
      const missingTables = requiredTables.filter((name) => !existingTables.has(name));
      if (missingTables.length) {
        throw new Error(`Missing database tables: ${missingTables.join(", ")}. Run npm run db:setup.`);
      }
      await connection.query("SELECT 1");
      console.log("PASS MySQL connection and required tables");
    } finally {
      await connection.end();
    }

    await list({ limit: 1, token: process.env.BLOB_READ_WRITE_TOKEN });
    console.log("PASS Vercel Blob token and API access");

    const smtpKeys = ["SMTP_HOST", "SMTP_USER", "SMTP_PASSWORD", "SMTP_FROM"];
    const configuredSmtpKeys = smtpKeys.filter((key) => process.env[key]);
    if (configuredSmtpKeys.length && configuredSmtpKeys.length !== smtpKeys.length) {
      throw new Error(
        `SMTP is partially configured. Set all of: ${smtpKeys.join(", ")}.`
      );
    }
    if (configuredSmtpKeys.length) {
      const port = Number(process.env.SMTP_PORT || "587");
      if (!Number.isInteger(port) || port < 1 || port > 65535) {
        throw new Error("SMTP_PORT must be a valid port number.");
      }
      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port,
        secure: process.env.SMTP_SECURE === "true",
        auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD },
      });
      await transporter.verify();
      console.log("PASS SMTP connection and authentication");
    } else {
      console.log("SKIP SMTP (optional; password reset email will be unavailable)");
    }

    if (process.env.APP_URL) {
      const healthUrl = new URL("/api/health", process.env.APP_URL);
      const response = await fetch(healthUrl);
      if (!response.ok) {
        throw new Error(`Application health check failed with HTTP ${response.status}.`);
      }
      console.log(`PASS deployed application health endpoint (${healthUrl.origin})`);
    } else {
      console.log("SKIP deployed HTTP smoke check (set APP_URL to the deployed origin)");
    }
  } catch (error) {
    console.error(
      `Deployment check failed: ${error instanceof Error ? error.message : "Unknown service error"}`
    );
    process.exitCode = 1;
  }
}
