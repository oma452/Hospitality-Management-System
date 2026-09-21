# Hospitality Management System

A full-stack hospitality CRM prototype built with FastAPI, SQL Server, and a static HTML/CSS/JS frontend. It supports guest management, preference tracking, stay history, and AI-assisted offer generation.

## Overview

This repository contains a single FastAPI service that:
- serves the frontend pages
- exposes REST endpoints for users, guests, preferences, stays, and offers
- reads secrets from Azure Key Vault
- connects to SQL Server via `pyodbc`
- generates personalized offers through Azure OpenAI

## Verified Features

- User creation (`POST /users`)
- User login (`POST /login`)
- Guest creation, listing, and lookup
- Guest preference create/update
- Stay recording with loyalty tier recalculation in backend logic
- Offer retrieval per guest
- AI offer generation and offer persistence
- Static frontend served by FastAPI (`/` and `/static/*`)

## Architecture & Project Structure

```text
.
├── backend/
│   ├── main.py          # FastAPI app, routes, static file mounting
│   ├── crud.py          # SQL operations and business logic
│   ├── db.py            # SQL Server connection string and connection factory
│   ├── keyvault.py      # Azure Key Vault secret client
│   ├── personalizer.py  # Azure OpenAI integration for offer generation
│   ├── models.py        # Pydantic request models
│   ├── password.py      # SHA-256 password hashing/verification helpers
│   └── config.py
├── frontend/
│   ├── login.html
│   ├── dashboard.html
│   ├── styles.css
│   └── app.js
├── schema.sql           # SQL Server schema for required tables
├── requirements.txt
└── README.md
```

## Tech Stack

- **Backend:** FastAPI, Uvicorn
- **Frontend:** HTML, CSS, JavaScript
- **Database:** SQL Server / Azure SQL
- **DB Driver:** pyodbc (ODBC Driver 17 for SQL Server)
- **Secrets:** Azure Key Vault (`azure-keyvault-secrets`, `azure-identity`)
- **AI:** Azure OpenAI (`openai` SDK)

## Prerequisites

- Python 3.10+
- SQL Server or Azure SQL
- ODBC Driver 17 for SQL Server
- Azure Key Vault with required secrets
- Azure credentials available to `DefaultAzureCredential` (for local development, for example via `az login`)

## Environment Configuration

The backend reads `KEY_VAULT_URL` from the **process environment** at runtime.

Required variable:

```env
KEY_VAULT_URL=https://your-key-vault-name.vault.azure.net/
```

Required Key Vault secrets (read by code):
- `db-server`
- `db-name`
- `db-username`
- `db-password`
- `AZURE-AI-ENDPOINT`
- `AZURE-AI-KEY`
- `AZURE-AI-MODEL`
- `AZURE-AI-API-VERSION`

## Installation

From the repository root:

```bash
python -m venv .venv
```

Activate:

```bash
# macOS / Linux
source .venv/bin/activate

# Windows PowerShell
.venv\Scripts\Activate.ps1
```

Install dependencies:

```bash
pip install -r requirements.txt
```

## Database Setup

Apply the SQL schema before running the app:

```bash
sqlcmd -S <server> -d <database> -i schema.sql
```

`schema.sql` creates the tables used by backend queries:
- `Users`
- `Guests`
- `GuestPreferences`
- `PastStays`
- `Offers`

## Run the Application

From the repository root:

```bash
uvicorn backend.main:app --reload
```

Open:
- `http://127.0.0.1:8000/` (login page)
- `http://127.0.0.1:8000/static/dashboard.html` (dashboard)

## API Endpoints (from `backend/main.py`)

| Method | Path | Purpose |
|---|---|---|
| GET | `/` | Serve `frontend/login.html` |
| POST | `/users` | Create user |
| POST | `/login` | Authenticate user |
| POST | `/guests` | Create guest |
| GET | `/guests/` | List guests |
| GET | `/guests/{guest_id}` | Get guest by ID |
| POST | `/guests/{guest_id}/preferences` | Add/update guest preferences |
| POST | `/stays` | Record stay |
| GET | `/guests/{guest_id}/offers` | Get stored offers for a guest |
| POST | `/guests/{guest_id}/generate-offer` | Generate and store AI offer |

## Frontend Usage Notes

- Login form posts to `/login`.
- On success, frontend stores returned `user` in `localStorage`.
- Frontend stores `auth_token` only if a `token` field is present in the response.
- The current backend login response includes `message` and `user` (no token generation in backend code).
- Dashboard loads guest counts and guest lists from `/guests/`.
- Sections marked **Soon** (Reservations, Analytics, Settings) are presentational placeholders.
- Several dashboard statistics (for example Active Bookings, Active Offers, Revenue, occupancy, average stay, satisfaction, repeat guests) are currently hard-coded UI values, not proven as live database metrics.

## Limitations & Security Notes

- CORS is fully open (`allow_origins=["*"]`).
- Authentication is not enforced server-side via JWT/session middleware.
- Passwords are hashed with SHA-256 helpers in `backend/password.py`.
- Secret retrieval depends on Azure Key Vault availability and valid Azure identity.
- No automated test suite is included in this repository.

## Future Improvements

- Add server-side auth tokens/session enforcement for protected routes.
- Restrict CORS origins for non-local deployments.
- Add automated tests for API and frontend behavior.
- Add migrations/versioning for schema evolution.
- Replace hard-coded dashboard stats with computed backend endpoints.

## Author / Ownership

Repository owner: **[@oma452](https://github.com/oma452)**.
