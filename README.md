# Smart Environmental Monitoring Dashboard for Sustainable Communities (`BCS506` VTU Mini Project)

A self-contained **Digital Twin** full-stack web application featuring a virtual IoT sensor simulator on the Node.js backend and an interactive real-time eco-tech dashboard on the React frontend.

## Folder Structure

```text
5thSem_EVS/
├── server/
│   ├── package.json
│   └── src/
│       ├── index.js        # Express + Socket.io server (3s broadcast loop)
│       ├── simulator.js    # 3-node virtual IoT simulator & anomaly injector
│       ├── scoring.js      # Normalization, Sustainability Index & threshold rules
│       └── ringBuffer.js   # In-memory ring buffer (last 100 readings/node)
└── client/
    ├── package.json
    ├── index.html
    ├── vite.config.js
    ├── tailwind.config.js
    ├── postcss.config.js
    └── src/
        ├── main.jsx
        ├── App.jsx
        ├── index.css
        ├── utils/
        │   ├── scoring.js
        │   └── csvExport.js
        └── components/
            ├── HeaderBar.jsx
            ├── SustainabilityHero.jsx
            ├── DomainScorecards.jsx
            ├── LiveTrendCharts.jsx
            ├── AlertsFeed.jsx
            ├── TelemetryTable.jsx
            └── SimulationControls.jsx
```

## Quick Start

### 1. Start the Backend Virtual IoT Server
```bash
cd server
npm install
npm start
```
Server runs on `http://localhost:4000` and broadcasts `sensor_update` events every 3 seconds.

### 2. Start the Frontend Dashboard
```bash
cd client
npm install
npm run dev
```
Open `http://localhost:5173` in your browser.
