const db = require('../config/db');

const historyController = {
  getAllHistory: (req, res) => {
    db.query(`
      SELECT 
        h.*, 
        a.name as asset_name, 
        u.name as user_name
      FROM history h 
      JOIN assets a ON h.assetId = a.id 
      JOIN users u ON h.userId = u.id
      ORDER BY h.borrowDate DESC
    `, (error, results) => {
      if (error) return res.status(500).json({ error: error.message });
      res.json(results);
    });
  },

  addToHistory: (req, res) => {
    const { 
      assetId, 
      borrowDate, 
      returnDate, 
      userId, 
      approvalBy, 
      receivedBy, 
      actualReturnDate 
    } = req.body;
    
    if (!assetId || !borrowDate || !returnDate || !userId) {
      return res.status(400).json({ 
        error: 'Missing required fields: assetId, borrowDate, returnDate, userId' 
      });
    }

    db.query(
      `INSERT INTO history 
       (assetId, borrowDate, returnDate, userId, approver_name, receiver_name, actualReturnDate) 
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [assetId, borrowDate, returnDate, userId, approvalBy, receivedBy, actualReturnDate || null],
      (error, results) => {
        if (error) return res.status(500).json({ error: error.message });
        res.status(201).json({
          message: 'History record added successfully',
          historyId: results.insertId
        });
      }
    );
  },

  getHistoryByUser: (req, res) => {
    const userId = req.params.userId;
    db.query(`
      SELECT 
        h.*, 
        a.name as asset_name, 
        a.imageUrl
      FROM history h 
      JOIN assets a ON h.assetId = a.id 
      WHERE h.userId = ?
      ORDER BY h.borrowDate DESC
    `, [userId], (error, results) => {
      if (error) return res.status(500).json({ error: error.message });
      res.json(results);
    });
  },

  getHistoryById: (req, res) => {
    const historyId = req.params.id;
    db.query(`
      SELECT 
        h.*, 
        a.name as asset_name, 
        u.name as user_name
      FROM history h 
      JOIN assets a ON h.assetId = a.id 
      JOIN users u ON h.userId = u.id
      WHERE h.id = ?
    `, [historyId], (error, results) => {
      if (error) return res.status(500).json({ error: error.message });
      if (results.length === 0) return res.status(404).json({ error: 'History record not found' });
      res.json(results[0]);
    });
  },

  updateHistory: (req, res) => {
    const historyId = req.params.id;
    const { actualReturnDate, receivedBy } = req.body;

    db.query(
      'UPDATE history SET actualReturnDate = ?, receiver_name = ? WHERE id = ?',
      [actualReturnDate, receivedBy, historyId],
      (error, results) => {
        if (error) return res.status(500).json({ error: error.message });
        if (results.affectedRows === 0) return res.status(404).json({ error: 'History record not found' });
        res.json({ message: 'History record updated successfully' });
      }
    );
  },

  deleteHistory: (req, res) => {
    const historyId = req.params.id;
    
    db.query('DELETE FROM history WHERE id = ?', [historyId], (error, results) => {
      if (error) return res.status(500).json({ error: error.message });
      if (results.affectedRows === 0) return res.status(404).json({ error: 'History record not found' });
      res.json({ message: 'History record deleted successfully' });
    });
  }
};

module.exports = historyController;