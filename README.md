# AI ATM Cash Denomination Balancer

This repository contains a MERN + Python FastAPI MVP for recommending ATM cash denominations across Rs 100, Rs 200, and Rs 500 notes. It uses historical transaction data to estimate remaining-day demand, then chooses a valid note combination that reduces the risk of one denomination running out early.

## Project Structure

- `client/` - React + Vite dashboard.
- `server/` - Express API, Mongo models, CSV upload, inventory and withdrawal flow.
- `ai-service/` - FastAPI forecasting and denomination optimizer.
- `docker-compose.yml` - Local MongoDB for persistence.

## Quick Start

1. Install dependencies:

   ```bash
   npm run install:all
   ```

   Optional: install the pandas/scikit-learn forecasting extras if your Python version has compatible wheels:

   ```bash
   npm run install:ml
   ```

2. Start MongoDB, or skip this step to use the server's in-memory demo mode:

   ```bash
   docker compose up -d mongo
   ```

3. Copy `.env.example` to `server/.env` and update values if needed.

4. Run all services:

   ```bash
   npm run dev
   ```

5. Open the dashboard at `http://localhost:5173`.

## CSV Format

Upload a CSV with these columns:

```csv
timestamp,amount,notes_100,notes_200,notes_500
2026-04-01T09:10:00,1700,0,1,3
2026-04-01T09:17:00,900,2,1,1
```

The server accepts `date` or `datetime` instead of `timestamp`, and also accepts simple note column aliases like `100`, `200`, and `500`.

## Core API

- `POST /api/data/upload` - Upload historical CSV data.
- `POST /api/atm/start-day` - Set opening note counts.
- `GET /api/atm/inventory` - Read current inventory.
- `POST /api/withdrawals/recommend` - Get a denomination recommendation.
- `POST /api/withdrawals/confirm` - Confirm dispensing and update inventory.
- `POST /ai/train` - Train the Python service with transaction records.
- `POST /ai/recommend` - Return forecast-aware denomination recommendation.

## Notes

The Express server uses MongoDB when `MONGO_URI` is reachable. If not, it starts with an in-memory store so the MVP can still be tested locally.

The AI service automatically uses pandas and scikit-learn when those packages are installed. Without them, it falls back to a historical-average forecaster and keeps the same API contract.
