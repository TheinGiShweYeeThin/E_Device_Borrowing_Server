const db = require('../config/db');

const historyController = {
  getAllHistory: (req, res) => {
    db.query(`
      SELECT 
        h.*, 
        a.name as asset_name, 
        borrower.name as borrower_name,
        approver.name as approver_name,
        receiver.name as receiver_name
      FROM history h 
      JOIN assets a ON h.assetId = a.id 
      JOIN users borrower ON h.userId = borrower.id
      LEFT JOIN users approver ON h.approvalId = approver.id
      LEFT JOIN users receiver ON h.receiverId = receiver.id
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
      approvalId, 
      receiverId, 
      actualReturnDate,
      status
    } = req.body;
    
    if (!assetId || !borrowDate || !returnDate || !userId) {
      return res.status(400).json({ 
        error: 'Missing required fields: assetId, borrowDate, returnDate, userId' 
      });
    }

    db.query(
      `INSERT INTO history 
       (assetId, borrowDate, returnDate, userId, approvalId, receiverId, actualReturnDate, status) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [assetId, borrowDate, returnDate, userId, approvalId, receiverId, actualReturnDate || null, status || 'completed'],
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
        a.imageUrl,
        approver.name as approver_name,
        receiver.name as receiver_name
      FROM history h 
      JOIN assets a ON h.assetId = a.id 
      LEFT JOIN users approver ON h.approvalId = approver.id
      LEFT JOIN users receiver ON h.receiverId = receiver.id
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
        borrower.name as borrower_name,
        approver.name as approver_name,
        receiver.name as receiver_name
      FROM history h 
      JOIN assets a ON h.assetId = a.id 
      JOIN users borrower ON h.userId = borrower.id
      LEFT JOIN users approver ON h.approvalId = approver.id
      LEFT JOIN users receiver ON h.receiverId = receiver.id
      WHERE h.id = ?
    `, [historyId], (error, results) => {
      if (error) return res.status(500).json({ error: error.message });
      if (results.length === 0) return res.status(404).json({ error: 'History record not found' });
      res.json(results[0]);
    });
  },

  updateHistory: (req, res) => {
    const historyId = req.params.id;
    const { actualReturnDate, receiverId } = req.body;

    db.query(
      'UPDATE history SET actualReturnDate = ?, receiverId = ? WHERE id = ?',
      [actualReturnDate, receiverId, historyId],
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
  },

  getHistoryByStaff: (req, res) => {
    const { assetId, userId, status } = req.query;
    let query = `
      SELECT 
        h.*, 
        a.name as asset_name, 
        borrower.name as borrower_name,
        approver.name as approver_name,
        receiver.name as receiver_name
      FROM history h 
      JOIN assets a ON h.assetId = a.id 
      JOIN users borrower ON h.userId = borrower.id
      LEFT JOIN users approver ON h.approvalId = approver.id
      LEFT JOIN users receiver ON h.receiverId = receiver.id
      WHERE 1=1
    `;
    const params = [];

    if (assetId) {
      query += ' AND h.assetId = ?';
      params.push(assetId);
    }
    if (userId) {
      query += ' AND h.userId = ?';
      params.push(userId);
    }
    if (status) {
      query += ' AND h.status = ?';
      params.push(status);
    }

    query += ' ORDER BY h.borrowDate DESC';

    db.query(query, params, (error, results) => {
      if (error) return res.status(500).json({ error: error.message });
      res.json(results);
    });
  }
};

module.exports = historyController;