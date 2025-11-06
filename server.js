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

app.use(express.static('public'));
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

// Add this test endpoint to verify images are accessible
app.get('/api/test-images', (req, res) => {
  const fs = require('fs');
  const path = require('path');

  const imagesDir = path.join(__dirname, 'public/images');

  try {
    const files = fs.readdirSync(imagesDir);
    const imageUrls = files.map(file => ({
      filename: file,
      url: `http://localhost:3000/images/${file}`,
      exists: fs.existsSync(path.join(imagesDir, file))
    }));

    res.json({
      message: 'Images directory scan',
      total_images: files.length,
      images: imageUrls
    });
  } catch (error) {
    res.status(500).json({
      error: 'Cannot read images directory',
      details: error.message
    });
  }
});

app.listen(PORT, () => {
  console.log(`Server is running on ${PORT}`);
});