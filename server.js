const express = require('express');
const cors = require('cors');
const db = require('./config/db');
const authRoutes = require('./routes/auth');
const assetsRoutes = require('./routes/assets');
const requestsRoutes = require('./routes/requests');
const historyRoutes = require('./routes/history');
const path = require('path');

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));
app.use('/api/auth', authRoutes);
app.use('/api/assets', assetsRoutes);
app.use('/api/requests', requestsRoutes);
app.use('/api/history', historyRoutes);


app.listen(PORT, () => {
  console.log(`Server is running on ${PORT}`);
});