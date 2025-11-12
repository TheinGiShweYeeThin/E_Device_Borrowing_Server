const db = require('../config/db');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const uploadPath = path.join(__dirname, '../../E-Device_Borrowing/project_1/assets/images/');
        if (!fs.existsSync(uploadPath)) {
      fs.mkdirSync(uploadPath, { recursive: true });
      console.log('🟢 Created upload directory:', uploadPath);
    }
    cb(null, uploadPath);
  },
  filename: function (req, file, cb) {
    const ext = path.extname(file.originalname);
    cb(null, Date.now() + ext);
  }
});

const uploadMiddleware = multer({ storage: storage }).single('image'); 
const assetsController = {
    uploadMiddleware, 

    getAllAssets: (req, res) => {
        const role = req.query.role; 
        
        let query = 'SELECT * FROM assets';
        const params = [];
        
        if (role === 'student') {
          query += ' WHERE status != "disabled"';
        }
        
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
        const { name, category } = req.body;
        const imageUrl = req.file ? req.file.filename : req.body.imageUrl; // ใช้ชื่อไฟล์ที่อัปโหลด หรือ URL เก่า (ถ้ามี)
        
        if (!name) {
          return res.status(400).json({ error: 'Asset name is required' });
        }

        db.query(
          'INSERT INTO assets (name, imageUrl, category, status) VALUES (?, ?, ?, "available")',
          [name, imageUrl, category || 'General'],
          (error, results) => {
            if (error) {
                if (req.file) {
                    fs.unlink(req.file.path, (unlinkErr) => {
                        if (unlinkErr) console.error('Error deleting uploaded file:', unlinkErr);
                    });
                }
                return res.status(500).json({ error: error.message });
            }
            res.status(201).json({
              message: 'Asset added successfully',
              assetId: results.insertId
            });
          }
        );
    },

    updateAsset: (req, res) => {
  const { id } = req.params;
  const { name, category, status, imageUrl } = req.body;

  const updates = [];
  const values = [];

  if (name !== undefined) {
    updates.push('name = ?');
    values.push(name);
  }
  if (category !== undefined) {
    updates.push('category = ?');
    values.push(category);
  }
  if (status !== undefined) {
    const allowedStatuses = ['available', 'disabled', 'pending', 'borrowed'];
    const normalizedStatus = status.toLowerCase();

    if (!allowedStatuses.includes(normalizedStatus)) {
      return res.status(400).json({
        message: `Invalid status value. Must be one of: ${allowedStatuses.join(', ')}`,
      });
    }

    updates.push('status = ?');
    values.push(normalizedStatus);
  }
  if (imageUrl !== undefined) {
    updates.push('imageUrl = ?');
    values.push(imageUrl);
  }

  if (updates.length === 0) {
    return res.status(400).json({ message: 'No fields provided for update.' });
  }

  values.push(id);
  const query = `UPDATE assets SET ${updates.join(', ')} WHERE id = ?`;

  db.query(query, values, (error, results) => {
    if (error) {
      console.error('❌ Error updating asset:', error);
      return res.status(500).json({ message: 'Database error while updating asset', error: error.sqlMessage });
    }
    if (results.affectedRows === 0) {
      return res.status(404).json({ message: 'Asset not found or no change detected' });
    }
    res.status(200).json({ message: 'Asset updated successfully' });
  });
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
    },

    getStaffAssets: (req, res) => {
      db.query('SELECT * FROM assets', (error, results) => {
        if (error) {
          console.error('Error fetching assets:', error);
          return res.status(500).json({ message: 'Error fetching assets from database' });
        }
        res.status(200).json(results);
      });
    },
    createAsset: (req, res) => {
  console.log('Headers:', req.headers);
  console.log('Body:', req.body);   // ต้องมี name, category, status
  console.log('File:', req.file);   // ต้องมีไฟล์ image

  const { name, category, status } = req.body || {};
  const imageUrl = req.file ? req.file.filename : 'default.png';

  if (!name || !category) {
    return res.status(400).json({ message: 'Name and Category are required.' });
  }

  const assetStatus = (status || 'available').toLowerCase();
  const allowedStatuses = ['available', 'disabled', 'pending', 'borrowed'];
  if (!allowedStatuses.includes(assetStatus)) {
    return res.status(400).json({ message: `Invalid status: ${assetStatus}` });
  }

  const query = 'INSERT INTO assets (name, imageUrl, status, category) VALUES (?, ?, ?, ?)';
  const values = [name, imageUrl, assetStatus, category];

  db.query(query, values, (error, results) => {
    if (error) {
      console.error('Error creating asset:', error);
      return res.status(500).json({ message: 'Error creating asset in database', error: error.sqlMessage });
    }
    res.status(201).json({
      id: results.insertId,
      message: 'Asset created successfully'
    });
  });
},
};

module.exports = assetsController;