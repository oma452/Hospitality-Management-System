# Hospitality Management System

A full-stack hospitality CRM for managing hotel guests, preferences, stay history, and AI-generated personalized offers.

The application combines a FastAPI backend, a static frontend dashboard, Azure Key Vault for secret management, Azure SQL via `pyodbc`, and Azure OpenAI for offer generation.

## Overview

This project is designed for hotel operations teams that need a lightweight internal system to:

- manage guest profiles
- store guest preferences
- record past stays and spending
- update loyalty tiers based on stay history
- generate personalized promotional offers with Azure OpenAI

The frontend is served directly by the backend, so the app can be run as a single service.

> **Team project.** Forked from [PizzaStev3/Hospitality-Management-System](https://github.com/PizzaStev3/Hospitality-Management-System).
> **My part:** _TODO (Omar): one line on what you built here._

## Features

- User registration and login
- Guest profile creation and lookup
- Guest preference creation and updates
- Stay recording with automatic loyalty tier recalculation
- Offer history retrieval
- AI-generated personalized offers based on loyalty tier, average spend, and preferences
- Responsive dashboard UI for day-to-day operations

## Tech Stack

- Backend: FastAPI
- Frontend: HTML, CSS, JavaScript
- Database: Azure SQL / SQL Server
- Database Driver: `pyodbc`
- Secret Management: Azure Key Vault
- Identity: `DefaultAzureCredential`
- AI Integration: Azure OpenAI

## Project Structure

```text
.
|-- backend/
|   |-- main.py             # FastAPI application and API routes
|   |-- crud.py             # Database operations
|   |-- db.py               # SQL Server connection builder
|   |-- keyvault.py         # Azure Key Vault secret access
|   |-- personalizer.py     # Azure OpenAI offer generation
|   |-- models.py           # Pydantic request models
|   |-- password.py         # Password hashing and verification
|   |-- config.py
|   `-- .env
|-- frontend/
|   |-- login.html
|   |-- dashboard.html
|   |-- styles.css
|   `-- app.js
`-- requirements.txt
```

## How It Works

1. The FastAPI app serves `frontend/login.html` at `/`.
2. Static assets are exposed from `/static`.
3. Login and guest operations are handled through REST endpoints.
4. Secrets such as database credentials and Azure OpenAI configuration are loaded from Azure Key Vault.
5. Offer generation uses Azure OpenAI and stores the generated result in the `Offers` table.

## Prerequisites

Before running the project, make sure you have:

- Python 3.10 or newer
- SQL Server or Azure SQL database with the required tables
- ODBC Driver 17 for SQL Server installed
- An Azure Key Vault containing the required secrets
- Azure credentials available for `DefaultAzureCredential`
- An Azure OpenAI deployment configured for chat completions

## Required Secrets

The backend expects `KEY_VAULT_URL` to be available as an environment variable. From Key Vault, it reads these secrets:

- `db-server`
- `db-name`
- `db-username`
- `db-password`
- `AZURE-AI-ENDPOINT`
- `AZURE-AI-KEY`
- `AZURE-AI-MODEL`
- `AZURE-AI-API-VERSION`

## Environment Setup

Create or update `backend/.env` with at least:

```env
KEY_VAULT_URL=https://your-key-vault-name.vault.azure.net/
```

If you are running locally, also ensure you are authenticated for Azure SDK access. One common approach is:

```bash
az login
```

## Installation

```bash
python -m venv .venv
```

Activate the virtual environment:

```bash
# Windows PowerShell
.venv\Scripts\Activate.ps1
```

```bash
# macOS / Linux
source .venv/bin/activate
```

Install dependencies:

```bash
pip install -r requirements.txt
```

## Running the Application

From the project root:

```bash
uvicorn backend.main:app --reload
```

Then open:

```text
http://127.0.0.1:8000
```

## API Endpoints

| Category | Method | Endpoint | Description |
| :--- | :--- | :--- | :--- |
| **Authentication** | `POST` | `/users` | Create a new user |
| **Authentication** | `POST` | `/login` | Authenticate a user |
| **Guests** | `POST` | `/guests` | Create a guest |
| **Guests** | `GET` | `/guests/` | List all guests |
| **Guests** | `GET` | `/guests/{guest_id}` | Get one guest |
| **Guests** | `POST` | `/guests/{guest_id}/preferences` | Add or update guest preferences |
| **Stays** | `POST` | `/stays` | Record a guest stay and recalculate loyalty tier |
| **Offers** | `GET` | `/guests/{guest_id}/offers` | Retrieve stored offers for a guest |
| **Offers** | `POST` | `/guests/{guest_id}/generate-offer` | Generate and store an AI-powered offer |

## Expected Database Entities

The code assumes the following tables already exist:

- `Users`
- `Guests`
- `GuestPreferences`
- `PastStays`
- `Offers`

The exact SQL Server schema is included in [schema.sql](schema.sql).

Run `schema.sql` in SQL Server Management Studio, Azure Data Studio, or with `sqlcmd` before starting the app.

```bash
sqlcmd -S <server> -d <database> -i schema.sql
```

The backend logic depends on those table names and columns matching the queries in [backend/crud.py](backend/crud.py).

## Frontend Notes

- `frontend/app.js` currently uses `API_BASE_URL = ''`, which is appropriate when the frontend is served by the same FastAPI application.
- Login redirects users to `/static/dashboard.html`.
- Authentication state is stored in `localStorage`.

## Deployment Notes

This project is structured in a way that fits well with Azure-hosted deployment:

- FastAPI backend hosted as a web app or container
- Azure SQL as the relational data store
- Azure Key Vault for secret retrieval
- Azure OpenAI for personalized guest offer generation

For production use, consider adding:

- JWT-based authentication
- role-based authorization on protected routes
- database migrations
- centralized logging and monitoring
- automated tests
- stricter CORS configuration

## Current Limitations

- CORS is fully open with `allow_origins=["*"]`
- No JWT or session-based backend auth enforcement
- No automated test suite is included yet
- No migration workflow is included yet beyond the base [schema.sql](schema.sql)
- Secret loading depends on a reachable Azure Key Vault

## Dependencies

Main Python dependencies from `requirements.txt`:

- `fastapi`
- `uvicorn`
- `pyodbc`
- `pydantic`
- `python-dotenv`
- `openai==1.40.2`
- `httpx==0.27.0`
- `azure-keyvault-secrets`
- `azure-identity`
