const express = require('express');
const fetch = require('node-fetch');
const os = require('os');

const app = express();
const PORT = process.env.PORT || 3000;
const BACKEND_URL = process.env.BACKEND_URL || 'http://backend-service:5000';

app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.get('/api/data', async (req, res) => {
  try {
    const response = await fetch(`${BACKEND_URL}/api/info`);
    const data = await response.json();
    res.json(data);
  } catch (err) {
    res.status(502).json({ error: 'backend unavailable', detail: err.message });
  }
});

app.get('/', async (req, res) => {
  let backendData = null;
  try {
    const response = await fetch(`${BACKEND_URL}/api/info`);
    backendData = await response.json();
  } catch (_) {}

  const backendInfo = backendData
    ? `
      <p>Pod: <strong>${backendData.pod_name}</strong></p>
      <p>Uptime: ${backendData.uptime}</p>
      <p>Time: ${backendData.timestamp}</p>
    `
    : '<p style="color: red">Backend unavailable</p>';

  res.send(`
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8">
        <title>Lab 5 — Kubernetes</title>
        <style>
          body { font-family: sans-serif; max-width: 700px; margin: 60px auto; padding: 0 20px; }
          h1   { color: #326ce5; }
          .card {
            background: #f4f8ff;
            border: 1px solid #c5d8f5;
            border-radius: 8px;
            padding: 20px;
            margin: 16px 0;
          }
        </style>
      </head>
      <body>
        <h1>Lab 5: Kubernetes</h1>

        <div class="card">
          <h2>Frontend</h2>
          <p>Pod: <strong>${os.hostname()}</strong></p>
          <p>Port: ${PORT}</p>
        </div>

        <div class="card">
          <h2>Backend (via DNS: backend-service)</h2>
          ${backendInfo}
        </div>
      </body>
    </html>
  `);
});

app.listen(PORT, () => console.log(`Frontend running on port ${PORT}`));
