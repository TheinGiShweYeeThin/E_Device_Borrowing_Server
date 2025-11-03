const express = require('express');
const cors = require('cors');
const db = require('./config/db');
const authRoutes = require('./routes/auth');
const assetsRoutes = require('./routes/assets');
const requestsRoutes = require('./routes/requests');
const historyRoutes = require('./routes/history');

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());


app.use('/api/auth', authRoutes);
app.use('/api/assets', assetsRoutes);
app.use('/api/requests', requestsRoutes);
app.use('/api/history', historyRoutes);

app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    message: 'Device Borrowing System Backend is running',
    database: 'Connected',
    timestamp: new Date().toISOString()
  });
});

app.get('/api/test-db', (req, res) => {
  db.query('SELECT COUNT(*) as asset_count FROM assets', (error, results) => {
    if (error) return res.status(500).json({ error: error.message });
    res.json({ 
      message: 'Database connection successful', 
      total_assets: results[0].asset_count 
    });
  });
});

app.listen(PORT, () => {
  console.log(`Server is running on ${PORT}`);
});