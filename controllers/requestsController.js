const db = require('../config/db');

const requestsController = {

  getAllHistory: (req, res) => {
    db.query(`
    SELECT 
      r.*,
      a.name as asset_name,
      u.name as student_name,
      approver.name as approver_name,
      receiver.name as receiver_name
    FROM requests r
    JOIN assets a ON r.assetId = a.id
    JOIN users u ON r.userId = u.id
    LEFT JOIN users approver ON r.approvalId = approver.id
    LEFT JOIN users receiver ON r.receiverId = receiver.id
    ORDER BY r.borrowDate DESC
  `, (error, results) => {
      if (error) return res.status(500).json({ error: error.message });
      res.json(results);
    });
  },

  getLecturerHistory: (req, res) => {
    const lecturerId = req.params.lecturerId;

    db.query(`
    SELECT 
      r.*,
      a.name as asset_name,
      a.imageUrl,
      u.name as student_name,
      receiver.name as receiver_name
    FROM requests r
    JOIN assets a ON r.assetId = a.id
    JOIN users u ON r.userId = u.id
    LEFT JOIN users receiver ON r.receiverId = receiver.id
    WHERE r.approvalId = ?
    ORDER BY r.borrowDate DESC
  `, [lecturerId], (error, results) => {
      if (error) return res.status(500).json({ error: error.message });
      res.json(results);
    });
  },

  getPendingRequests: (req, res) => {
    db.query(`
      SELECT 
        r.*,
        a.name as asset_name,
        a.imageUrl,
        u.name as student_name
      FROM requests r
      JOIN assets a ON r.assetId = a.id
      JOIN users u ON r.userId = u.id
      WHERE r.status = 'pending'
      ORDER BY r.borrowDate ASC
    `, (error, results) => {
      if (error) return res.status(500).json({ error: error.message });
      res.json(results);
    });
  },

  getStudentTodayRequests: (req, res) => {
    const userId = req.params.userId;
    const today = new Date().toISOString().split('T')[0];

    db.query(`
    SELECT 
      r.*,
      a.name as asset_name,
      a.imageUrl,
      approver.name as approver_name
    FROM requests r
    JOIN assets a ON r.assetId = a.id
    LefT JOIN users approver ON r.approvalId = approver.id
    WHERE r.userId = ? 
      AND r.borrowDate = ?
      AND r.status IN ('pending', 'borrowed')
    ORDER BY r.borrowDate DESC
  `, [userId, today], (error, results) => {
      if (error) return res.status(500).json({ error: error.message });
      res.json(results);
    });
  },
  getStudentRequests: (req, res) => {
    const userId = req.params.userId;

    db.query(`
      SELECT 
        r.*,
        a.name as asset_name,
        a.imageUrl,
        a.status as asset_status,
        approver.name as approver_name,
        receiver.name as receiver_name
      FROM requests r
      JOIN assets a ON r.assetId = a.id
      Left JOIN users approver ON r.approvalId = approver.id
      LEFT JOIN users receiver ON r.receiverId = receiver.id
      WHERE r.userId = ? AND r.status IN ('pending', 'borrowed')
      ORDER BY r.borrowDate DESC
    `, [userId], (error, results) => {
      if (error) return res.status(500).json({ error: error.message });
      res.json(results);
    });
  },

  getStudentHistory: (req, res) => {
    const userId = req.params.userId;

    db.query(`
      SELECT 
        r.*,
        a.name as asset_name,
        a.imageUrl,
        approver.name as approver_name,
        receiver.name as receiver_name
      FROM requests r
      JOIN assets a ON r.assetId = a.id
      LEFT JOIN users approver ON r.approvalId = approver.id
      LEFT JOIN users receiver ON r.receiverId = receiver.id
      WHERE r.userId = ? AND r.status IN ('rejected', 'returned')
      ORDER BY r.borrowDate DESC
    `, [userId], (error, results) => {
      if (error) return res.status(500).json({ error: error.message });
      res.json(results);
    });
  },

  createRequest: (req, res) => {
    const { assetId, userId, borrowDate, returnDate } = req.body;

    if (!assetId || !userId || !borrowDate || !returnDate) {
      return res.status(400).json({
        error: 'Asset ID, User ID, Borrow Date and Return Date are required'
      });
    }

    const today = new Date().toISOString().split('T')[0];
    if (borrowDate < today) {
      return res.status(400).json({ error: 'Borrow date must be from today' });
    }
    if (returnDate < borrowDate) {
      return res.status(400).json({ error: 'Return date must be after borrow date' });
    }

    db.query(
      `SELECT id FROM requests WHERE userId = ? AND borrowDate = ? AND status IN ('pending', 'borrowed')`,
      [userId, borrowDate],
      (error, results) => {
        if (error) return res.status(500).json({ error: error.message });

        if (results.length > 0) {
          return res.status(400).json({
            error: 'You can only borrow one asset per day'
          });
        }

        db.query(
          'SELECT * FROM assets WHERE id = ? AND status = "available"',
          [assetId],
          (error, assetResults) => {
            if (error) return res.status(500).json({ error: error.message });

            if (assetResults.length === 0) {
              return res.status(400).json({
                error: 'Asset not available for borrowing'
              });
            }

            db.query(
              'INSERT INTO requests (assetId, borrowDate, returnDate, userId, status) VALUES (?, ?, ?, ?, "pending")',
              [assetId, borrowDate, returnDate, userId],
              (error, results) => {
                if (error) return res.status(500).json({ error: error.message });

                db.query(
                  'UPDATE assets SET status = "pending" WHERE id = ?',
                  [assetId],
                  (updateError) => {
                    if (updateError) {
                      console.error('Failed to update asset status:', updateError);
                      return res.status(500).json({ error: 'Failed to update asset status' });
                    }

                    res.status(201).json({
                      message: 'Borrow request submitted successfully',
                      requestId: results.insertId
                    });
                  }
                );
              }
            );
          }
        );
      }
    );
  },

  approveOrRejectRequest: (req, res) => {
    const requestId = req.params.id;
    const { action, rejectionReason, lecturerId } = req.body;
  
  
    db.query(`
      SELECT r.*, a.status as asset_status, a.id as asset_id
      FROM requests r 
      JOIN assets a ON r.assetId = a.id 
      WHERE r.id = ? AND r.status = 'pending'
    `, [requestId], (error, results) => {
      if (error) {
        return res.status(500).json({ error: error.message });
      }
      
      if (results.length === 0) {
        return res.status(404).json({ error: 'Pending request not found' });
      }
  
      const request = results[0];
      const assetId = request.asset_id;
      
      const updateRequest = (callback) => {
        if (action === 'approve') {
          db.query(
            'UPDATE requests SET status = "borrowed", approvalId = ? WHERE id = ?',
            [lecturerId, requestId],
            callback
          );
        } else {
          db.query(
            'UPDATE requests SET status = "rejected", approvalId = ?, rejectionReason = ? WHERE id = ?',
            [lecturerId, rejectionReason || 'No reason provided', requestId],
            callback
          );
        }
      };
  
      const updateAsset = (assetStatus, callback) => {
        
        db.query(
          'UPDATE assets SET status = ? WHERE id = ?',
          [assetStatus, assetId],
          callback
        );
      };
  
      updateRequest((error, results) => {
        if (error) {
          return res.status(500).json({ error: error.message });
        }
  
        const assetStatus = action === 'approve' ? 'borrowed' : 'available'; 
        
        updateAsset(assetStatus, (error, assetResults) => {
          if (error) {
            // If asset update fails, revert the request
            const revertStatus = 'pending';
            db.query(
              'UPDATE requests SET status = ? WHERE id = ?',
              [revertStatus, requestId],
              (revertError) => {
                console.error('Failed to revert request:', revertError);
              }
            );
            return res.status(500).json({ 
              error: 'Failed to update asset status. Request reverted.' 
            });
          }
  
          res.json({
            message: `Request ${action === 'approve' ? 'approved' : 'rejected'} successfully`,
            assetUpdated: true
          });
        });
      });
    });
  },

  getBorrowedRequests: (req, res) => {
    db.query(`
      SELECT 
        r.*,
        a.name as asset_name,
        a.imageUrl,
        u.name as student_name
      FROM requests r
      JOIN assets a ON r.assetId = a.id
      JOIN users u ON r.userId = u.id
      WHERE r.status = 'borrowed'
      ORDER BY r.returnDate ASC
    `, (error, results) => {
      if (error) return res.status(500).json({ error: error.message });
      res.json(results);
    });
  },

  deleteRequest: (req, res) => {
    const requestId = req.params.id;

    db.query(
      'SELECT assetId, status FROM requests WHERE id = ?',
      [requestId],
      (error, requestResults) => {
        if (error) return res.status(500).json({ error: error.message });

        if (requestResults.length > 0) {
          const request = requestResults[0];

          if (request.status === 'pending' || request.status === 'borrowed') {
            db.query(
              'UPDATE assets SET status = "available" WHERE id = ?',
              [request.assetId],
              (assetError) => {
                if (assetError) {
                  console.error('Failed to update asset status:', assetError);
                }
              }
            );
          }
        }

        db.query('DELETE FROM requests WHERE id = ?', [requestId], (deleteError, results) => {
          if (deleteError) return res.status(500).json({ error: deleteError.message });
          res.json({ message: 'Request deleted successfully' });
        });
      }
    );
  },
  getReturningRequests: (req, res) => {
  db.query(`
    SELECT 
      r.id,
      a.id AS assetId,
      a.name AS asset_name,
      u.id AS userId,
      u.name AS student_name,
      approver.name AS approver_name,
      receiver.name AS receiver_name,
      r.borrowDate,
      r.returnDate
    FROM requests r
    JOIN assets a ON r.assetId = a.id
    JOIN users u ON r.userId = u.id
    LEFT JOIN users approver ON r.approvalId = approver.id
    LEFT JOIN users receiver ON r.receiverId = receiver.id
    WHERE r.status = 'borrowed'
    ORDER BY r.returnDate ASC
  `, (error, results) => {
    if (error) return res.status(500).json({ error: error.message });
    res.json(results);
  });
},

    processReturn: (req, res) => {
    const requestId = req.params.id;
    const { staffId } = req.body; // ไอดีของคนกด return

    if (!staffId) {
        return res.status(400).json({ error: 'Staff ID is required' });
    }

    // 1. ดึง request ที่ status = 'borrowed'
    db.query(
        `SELECT * FROM requests WHERE id = ? AND status = 'borrowed'`,
        [requestId],
        (err, results) => {
            if (err) return res.status(500).json({ error: err.message });
            if (results.length === 0) return res.status(404).json({ error: 'Borrowed request not found' });

            const request = results[0];
            const assetId = request.assetId;

            const now = new Date(); // วันที่ปัจจุบัน
            const formattedDate = now.toISOString().slice(0, 19).replace('T', ' '); // YYYY-MM-DD HH:MM:SS

            // 2. อัปเดต request: status = 'returned', receiverId = staffId, actualReturnDate = now
            db.query(
                'UPDATE requests SET status = "returned", receiverId = ?, actualReturnDate = ? WHERE id = ?',
                [staffId, formattedDate, requestId],
                (err, updateRequest) => {
                    if (err) return res.status(500).json({ error: err.message });

                    // 3. อัปเดต asset: status = 'available'
                    db.query(
                        'UPDATE assets SET status = "available" WHERE id = ?',
                        [assetId],
                        (err, updateAsset) => {
                            if (err) return res.status(500).json({ error: err.message });

                            res.json({
                                message: 'Return processed successfully',
                                requestId: requestId,
                                assetId: assetId,
                                receiverId: staffId,
                                actualReturnDate: formattedDate
                            });
                        }
                    );
                }
            );
        }
    );
}
};

module.exports = requestsController;