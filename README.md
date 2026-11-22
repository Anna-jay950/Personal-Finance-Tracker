# Personal Finance Tracker

Track personal income and expenses in Ghana cedis. The application stores
transactions locally as JSON and can create and restore validated backups.

## Run the web app locally

1. Install the Python API dependencies from the repository root:

   ```powershell
   python -m venv .venv
   .\.venv\Scripts\python.exe -m pip install -r requirements.txt
   ```

2. Install and start the frontend and API:

   ```powershell
   cd frontend
   npm install
   npm run dev
   ```

3. Open the Vite URL printed in the terminal. The `dev` script starts FastAPI
   alongside Vite, so `/api` requests are available through the same browser
   origin. Keep the terminal open; press Ctrl+C to stop both servers.

See [frontend/README.md](frontend/README.md) for the production build command.

## Features

- Add and list income and expense transactions.
- View income, expense, and balance totals.
- Search and filter transactions in the web interface.
- Create automatic and manual backups, review backup history, and restore a
  validated backup with a safety copy of existing data.
- Continue using the command-line menu with `python main.py`.

Editing and deleting transactions, budgets, recurring transactions, and
detailed financial reports are not implemented yet.