# DriveGo

🌐 **Live Website:** https://drivego-app-iota.vercel.app/


## Overview

DriveGo is a centralized platform where organizations and organizers publish donation drives, and donors discover, verify, and support causes. DriveGo connects communities with verified donation campaigns by organizing drives across categories, providing community veracity fact-checking, accepted item tracking, campaign updates, and direct links to official campaign posts.

## Tech Stack

![Next.js](https://img.shields.io/badge/Next.js%2016-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React%2019-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL-4479A1?style=for-the-badge&logo=mysql&logoColor=white)
![Vercel](https://img.shields.io/badge/Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)

## Features

- **Centralized Drive Directory** — Explore drives filtered by category, urgency, status, and location.
- **Official Campaign Posts** — Direct external links to official organizer posts on social media and organization sites.
- **Community Veracity Fact-Checking** — Crowdsourced verification with True/False voting and admin verification badges to protect donors against fraud.
- **Accepted Items Checklist** — Itemized lists of needed goods with quantities, units, and urgency levels.
- **Organizer Dashboard** — Manage campaigns, post progress updates, and monitor donor involvement.
- **Admin Moderation Portal** — Review incoming drives, approve/reject submissions, and manage platform safety.
- **Saved Drives & Following** — Bookmark drives for later and follow organizations for campaign notifications.
- **Secure Authentication** — MySQL-backed accounts, scrypt password hashes, and server-side sessions.

## Local setup

1. Install and start MySQL Server. Copy `.env.example` to `.env`.
2. Create an empty database named `drivego` (or use the database name your provider assigned) and set `DATABASE_URL` to its MySQL connection string, for example `mysql://USER:PASSWORD@localhost:3306/drivego`. URL-encode special characters in the username or password.
3. Run `npm run db:setup`. This applies idempotent `CREATE TABLE IF NOT EXISTS` statements using the configured connection, so the database account needs table-creation privileges. This creates missing tables but does not migrate existing ones; review and back up existing data before schema changes.
4. Create a Vercel Blob store and set `BLOB_READ_WRITE_TOKEN` in `.env`. Image uploads use Blob storage rather than the server's local filesystem.
5. To enable password reset emails, set `SMTP_HOST`, `SMTP_USER`, `SMTP_PASSWORD`, and `SMTP_FROM`. `SMTP_PORT` is optional and defaults to `587`; set `SMTP_SECURE=true` when your mail provider requires TLS on connection. These settings are optional when password reset is not needed.
6. Install packages with `npm install`, then start the app with `npm run dev`.

Database operations use parameterized MySQL queries. Authentication sessions and password reset tokens are stored in MySQL; new accounts are active immediately. To make an account an administrator, register it first, then run `UPDATE profiles SET role = 'ADMIN' WHERE email = 'your-email@example.com';` in MySQL Workbench.

For Vercel deployment, configure `DATABASE_URL`, `BLOB_READ_WRITE_TOKEN`, and any required SMTP settings as project environment variables in the Vercel project settings. Set `APP_URL` to the deployed origin to include an HTTP health smoke check. Run `npm run deployment:check` after applying the schema; it checks MySQL connectivity and required tables, Blob token access, optional SMTP authentication, and (when `APP_URL` is set) the deployed `/api/health` endpoint. Do not rely on local disk for uploaded images.
