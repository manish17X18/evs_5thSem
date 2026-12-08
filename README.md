# Smart Environmental Monitoring Dashboard for Sustainable Communities (`BCS506`)

A self-contained **Digital Twin** software prototype simulating campus environmental IoT telemetry in real time. Built with **React + Vite + Tailwind CSS** on the frontend, **Node.js + Express + Socket.IO** on the backend, an **in-memory ring buffer** (last 100 readings per location), and **Docker Compose** for containerized deployment.

> **Note:** This is a software prototype using a virtual IoT sensor simulator. It does not connect to physical hardware sensors or external databases.

## Architecture & Features

- **3 Virtual Campus Locations:** `node-1` (**Main Gate**), `node-2` (**Academic Block**), and `node-3` (**Cafeteria & Hostel**), broadcasting telemetry every 3 seconds via Socket.IO (`sensor_update`).
- **Campus Overview & Location Details:** Side-by-side status cards (`Good`, `Moderate`, `Poor`, `Critical`) with click-to-inspect location filtering and campus-wide vs. location comparisons.
- **Sustainability Index & Domain Analytics:** Weighted scoring (`0.30` Air, `0.20` Noise, `0.25` Energy, `0.25` Waste) with per-domain contribution breakdown and dynamic weight sliders.
- **Historical Trends:** Last 25 readings across **PM2.5 & PM10** (`µg/m³`), **Noise** (`dB`), **Energy** (`kWh`), and **Waste Fill** (`%`) with Min/Avg/Max summaries.
- **Centralized Alert Management:** Global alert banner and filterable active alerts feed (by severity and environmental category) with 30-second backend cooldown + client-side deduplication.
- **Telemetry Log & CSV Export:** Filterable live telemetry table with `.csv` export.
- **Demo & Fault Injection Console:** Separated simulation controls to trigger Air, Noise, Energy, or Waste anomalies and reset all nodes.

## Running with Docker Compose (Recommended)

```powershell
docker compose up --build
```
- **Frontend Dashboard:** `http://localhost:5173`
- **Backend Server:** `http://localhost:4000`

## Running Locally (Development)

1. **Backend:**
   ```powershell
   cd server
   npm install
   npm start
   ```
2. **Frontend:**
   ```powershell
   cd client
   npm install
   npm run dev
   ```
   Open `http://localhost:5173` in your browser.
