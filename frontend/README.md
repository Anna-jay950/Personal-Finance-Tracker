# Personal Finance Tracker

## Run locally

From the repository root, install the Python API dependencies:

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
```

Install the frontend dependencies and start both the API and React development
server:

```powershell
cd frontend
npm install
npm run dev
```

Open the local URL printed by Vite. The development command starts FastAPI on
`127.0.0.1:8000` and proxies `/api` requests to it. Keep the terminal open while
using the app and press Ctrl+C to stop both servers.

To build the frontend for serving through FastAPI:

```powershell
npm run build
cd ..
.\.venv\Scripts\python.exe -m uvicorn backend.api:app --host 127.0.0.1 --port 8000
```

The app is intended for local, single-user use. Transaction records stay in
`data/transactions.json`; generated backups stay in `backups/`.
