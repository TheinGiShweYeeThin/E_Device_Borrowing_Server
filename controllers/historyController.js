const db = require('../config/db');

const historyController = {
  getAllHistory: (req, res) => {
    db.query(`
      SELECT h.*, a.name as asset_name, u.name as user_name 
      FROM history h 
      JOIN assets a ON h.assetId = a.id 
      JOIN users u ON h.userId = u.id
      ORDER BY h.borrowDate DESC
    `, (error, results) => {
      if (error) return res.status(500).json({ error: error.message });
      res.json(results);
    });
  },

  getHistoryByUser: (req, res) => {
    const userId = req.params.userId;
    db.query(`
      SELECT h.*, a.name as asset_name, a.imageUrl 
      FROM history h 
      JOIN assets a ON h.assetId = a.id 
      WHERE h.userId = ?
      ORDER BY h.borrowDate DESC
    `, [userId], (error, results) => {
      if (error) return res.status(500).json({ error: error.message });
      res.json(results);
    });
  },

  addToHistory: (req, res) => {
    const { assetId, borrowDate, returnDate, userId, approvalId, receiverId, actualReturnDate } = req.body;
    
    db.query(
      'INSERT INTO history (assetId, borrowDate, returnDate, userId, approvalId, receiverId, actualReturnDate) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [assetId, borrowDate, returnDate, userId, approvalId, receiverId, actualReturnDate],
      (error, results) => {
        if (error) return res.status(500).json({ error: error.message });
        res.status(201).json({
          message: 'History record added successfully',
          historyId: results.insertId
        });
      }
    );
  }
};

module.exports = historyController;