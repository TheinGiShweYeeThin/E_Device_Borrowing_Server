const db = require('../config/db');

const assetsController = {
  getAllAssets: (req, res) => {
    db.query('SELECT * FROM assets WHERE status = "available"', (error, results) => {
      if (error) return res.status(500).json({ error: error.message });
      res.json(results);
    });
  },

  getAssetById: (req, res) => {
    const assetId = req.params.id;
    db.query('SELECT * FROM assets WHERE id = ?', [assetId], (error, results) => {
      if (error) return res.status(500).json({ error: error.message });
      if (results.length === 0) return res.status(404).json({ error: 'Asset not found' });
      res.json(results[0]);
    });
  },

  updateAsset: (req, res) => {
    const assetId = req.params.id;
    const { quantity, status } = req.body;
    
    db.query(
      'UPDATE assets SET quantity = ?, status = ? WHERE id = ?',
      [quantity, status, assetId],
      (error, results) => {
        if (error) return res.status(500).json({ error: error.message });
        res.json({ message: 'Asset updated successfully' });
      }
    );
  }
};

module.exports = assetsController;