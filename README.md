# NaijaEats

NaijaEats is a food ordering platform with separate experiences for customers, restaurants, and riders.

## Apps

- `api` - Express and PostgreSQL backend.
- `client/customer-web` - Customer ordering website.
- `client/customer-app` - Customer app UI.
- `client/restaurant-dashboard` - Restaurant owner dashboard.
- `client/rider-app` - Rider delivery dashboard.
- `assets/brand` - Shared logo and brand assets.

## Requirements

- Node.js
- npm
- PostgreSQL

## Environment Setup

Each app has an `.env.example`. Copy it to `.env` before running locally.

```sh
cp api/.env.example api/.env
cp client/customer-web/.env.example client/customer-web/.env
cp client/customer-app/.env.example client/customer-app/.env
cp client/restaurant-dashboard/.env.example client/restaurant-dashboard/.env
cp client/rider-app/.env.example client/rider-app/.env
```

Set a real `AUTH_TOKEN_SECRET` in `api/.env` before using anything outside local development.

## Database Setup

Create the local database and apply the schema:

```sh
createdb naijaeats
psql -d naijaeats -f api/sql/naijaeats_schema.sql
```

Optional demo catalog data:

```sh
cd api
npm run db:seed-demo
```

## Install Dependencies

Run this once in each project:

```sh
cd api && npm install
cd ../client/customer-web && npm install
cd ../customer-app && npm install
cd ../restaurant-dashboard && npm install
cd ../rider-app && npm install
```

## Run Locally

Start the API:

```sh
cd api
npm run dev
```

Start any frontend:

```sh
cd client/customer-web
npm run dev
```

Use the same `npm run dev` command inside `client/customer-app`, `client/restaurant-dashboard`, or `client/rider-app`.

## Build Checks

Before committing, run:

```sh
cd api && npm run build
cd ../client/customer-web && npm run build
cd ../customer-app && npm run build
cd ../restaurant-dashboard && npm run build
cd ../rider-app && npm run build
```

## Commit Hygiene

Do not commit local `.env` files, `node_modules`, `dist`, build folders, uploaded files, or logs. Commit `.env.example`, source files, SQL files, brand assets, package files, and lock files.
