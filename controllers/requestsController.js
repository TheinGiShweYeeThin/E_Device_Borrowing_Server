const db = require('../config/db');

const requestsController = {
  getAllRequests: (req, res) => {
    db.query(`
      SELECT r.*, a.name as asset_name, u.name as user_name 
      FROM requests r 
      JOIN assets a ON r.assetId = a.id 
      JOIN users u ON r.userId = u.id
    `, (error, results) => {
      if (error) return res.status(500).json({ error: error.message });
      res.json(results);
    });
  },

  getRequestsByUser: (req, res) => {
    const userId = req.params.userId;
    db.query(`
      SELECT r.*, a.name as asset_name, a.imageUrl 
      FROM requests r 
      JOIN assets a ON r.assetId = a.id 
      WHERE r.userId = ?
    `, [userId], (error, results) => {
      if (error) return res.status(500).json({ error: error.message });
      res.json(results);
    });
  },

  createRequest: (req, res) => {
    const { assetId, userId } = req.body;
    
    if (!assetId || !userId) {
      return res.status(400).json({ error: 'Asset ID and User ID are required' });
    }

    const today = new Date().toISOString().split('T')[0]; 
    const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().split('T')[0];

    db.query(
      'SELECT id FROM requests WHERE userId = ? AND borrowDate = ?',
      [userId, today],
      (error, results) => {
        if (error) return res.status(500).json({ error: error.message });
        
        if (results.length > 0) {
          return res.status(400).json({ 
            error: 'You can only borrow one asset per day' 
          });
        }

        db.query(
          'SELECT * FROM assets WHERE id = ? AND status = "available" AND quantity > 0',
          [assetId],
          (error, assetResults) => {
            if (error) return res.status(500).json({ error: error.message });
            
            if (assetResults.length === 0) {
              return res.status(400).json({ 
                error: 'Asset not available or out of stock' 
              });
            }

            db.query(
              'INSERT INTO requests (assetId, borrowDate, returnDate, userId, status) VALUES (?, ?, ?, ?, "pending")',
              [assetId, today, tomorrow, userId],
              (error, results) => {
                if (error) return res.status(500).json({ error: error.message });
                
                res.status(201).json({
                  message: 'Borrow request submitted successfully',
                  requestId: results.insertId,
                  borrowDate: today,
                  returnDate: tomorrow
                });
              }
            );
          }
        );
      }
    );
  },

  updateRequestStatus: (req, res) => {
    const requestId = req.params.id;
    const { status, approvalId } = req.body;
    if (!status) return res.status(400).json({ error: 'Status is required' });

    db.query(
      'UPDATE requests SET status = ?, approvalId = ? WHERE id = ?',
      [status, approvalId, requestId],
      (error, results) => {
        if (error) return res.status(500).json({ error: error.message });
        res.json({ message: 'Request updated successfully' });
      }
    );
  },

  deleteRequest: (req, res) => {
    const requestId = req.params.id;
    db.query('DELETE FROM requests WHERE id = ?', [requestId], (error, results) => {
      if (error) return res.status(500).json({ error: error.message });
      res.json({ message: 'Request deleted successfully' });
    });
  },

  getTodayRequestsByUser: (req, res) => {
    const userId = req.params.userId;
    const today = new Date().toISOString().split('T')[0];
    
    db.query(`
      SELECT r.*, a.name as asset_name, a.imageUrl 
      FROM requests r 
      JOIN assets a ON r.assetId = a.id 
      WHERE r.userId = ? AND r.borrowDate = ?
    `, [userId, today], (error, results) => {
      if (error) return res.status(500).json({ error: error.message });
      res.json(results);
    });
  }
};

module.exports = requestsController;