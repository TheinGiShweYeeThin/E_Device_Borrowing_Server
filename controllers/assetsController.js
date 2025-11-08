const db = require('../config/db');

const assetsController = {

  getAllAssets: (req, res) => {
    const role = req.query.role; 
    
    let query = 'SELECT * FROM assets';
    const params = [];
    
    if (role === 'student') {
      query += ' WHERE status = "available"';
    }

    query += ' ORDER BY name ASC';
    
    db.query(query, params, (error, results) => {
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

  addAsset: (req, res) => {
    const { name, imageUrl, category } = req.body;
    
    if (!name) {
      return res.status(400).json({ error: 'Asset name is required' });
    }

    db.query(
      'INSERT INTO assets (name, imageUrl, category, status) VALUES (?, ?, ?, "available")',
      [name, imageUrl, category || 'General'],
      (error, results) => {
        if (error) return res.status(500).json({ error: error.message });
        res.status(201).json({
          message: 'Asset added successfully',
          assetId: results.insertId
        });
      }
    );
  },

  updateAsset: (req, res) => {
    const assetId = req.params.id;
    const { name, imageUrl, status, category } = req.body;
    
    if (!name) {
      return res.status(400).json({ error: 'Asset name is required' });
    }

    db.query('SELECT * FROM assets WHERE id = ?', [assetId], (error, results) => {
      if (error) return res.status(500).json({ error: error.message });
      if (results.length === 0) return res.status(404).json({ error: 'Asset not found' });

      const currentAsset = results[0];
      
      if (status && status !== currentAsset.status) {
        if ((currentAsset.status === 'borrowed' || currentAsset.status === 'pending') && status === 'available') {
          return res.status(400).json({ 
            error: `Cannot change status from ${currentAsset.status} to available. Asset must be returned or request must be processed first.` 
          });
        }
        
        if (currentAsset.status === 'available' && (status === 'borrowed' || status === 'pending')) {
          return res.status(400).json({ 
            error: `Cannot change status from available to ${status}. Asset must be requested/borrowed through the normal process.` 
          });
        }
      }

      db.query(
        'UPDATE assets SET name = ?, imageUrl = ?, status = ?, category = ? WHERE id = ?',
        [name, imageUrl, status || currentAsset.status, category || currentAsset.category, assetId],
        (error, results) => {
          if (error) return res.status(500).json({ error: error.message });
          res.json({ 
            message: 'Asset updated successfully',
            asset: {
              id: assetId,
              name,
              imageUrl,
              status: status || currentAsset.status,
              category: category || currentAsset.category
            }
          });
        }
      );
    });
  },

  disableAsset: (req, res) => {
    const assetId = req.params.id;
    
    db.query('SELECT status FROM assets WHERE id = ?', [assetId], (error, results) => {
      if (error) return res.status(500).json({ error: error.message });
      if (results.length === 0) return res.status(404).json({ error: 'Asset not found' });
      
      if (results[0].status !== 'available') {
        return res.status(400).json({ error: 'Can only disable available assets' });
      }

      db.query(
        'UPDATE assets SET status = "disabled" WHERE id = ?',
        [assetId],
        (error, updateResults) => {
          if (error) return res.status(500).json({ error: error.message });
          res.json({ message: 'Asset disabled successfully' });
        }
      );
    });
  },

  enableAsset: (req, res) => {
    const assetId = req.params.id;
    
    db.query(
      'UPDATE assets SET status = "available" WHERE id = ? AND status = "disabled"',
      [assetId],
      (error, results) => {
        if (error) return res.status(500).json({ error: error.message });
        if (results.affectedRows === 0) return res.status(404).json({ error: 'Asset not found or not disabled' });
        res.json({ message: 'Asset enabled successfully' });
      }
    );
  },

  deleteAsset: (req, res) => {
    const assetId = req.params.id;
    
    db.query('SELECT status FROM assets WHERE id = ?', [assetId], (error, results) => {
      if (error) return res.status(500).json({ error: error.message });
      if (results.length === 0) return res.status(404).json({ error: 'Asset not found' });
      
      if (results[0].status !== 'disabled') {
        return res.status(400).json({ error: 'Can only delete disabled assets' });
      }

      db.query('DELETE FROM assets WHERE id = ?', [assetId], (error, deleteResults) => {
        if (error) return res.status(500).json({ error: error.message });
        res.json({ message: 'Asset deleted successfully' });
      });
    });
  },

  getAssetsByCategory: (req, res) => {
    const category = req.params.category;
    const role = req.query.role;
    
    let query = 'SELECT * FROM assets WHERE category = ?';
    const params = [category];
    
    if (role === 'student') {
      query += ' AND status = "available"';
    } 
    
    db.query(query, params, (error, results) => {
      if (error) return res.status(500).json({ error: error.message });
      res.json(results);
    });
  }
};

module.exports = assetsController;