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
    const { assetId, userId, borrowDate, returnDate } = req.body;
    
    if (!assetId || !userId) {
      return res.status(400).json({ error: 'Asset ID and User ID are required' });
    }

    const today = borrowDate ? new Date(borrowDate).toISOString().split('T')[0] : new Date().toISOString().split('T')[0];
    const tomorrow = returnDate ? new Date(returnDate).toISOString().split('T')[0] : new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().split('T')[0];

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
                
                db.query(
                  'UPDATE assets SET status = "pending" WHERE id = ?',
                  [assetId],
                  (updateError) => {
                    if (updateError) {
                      console.error('Failed to update asset status:', updateError);
                    }
                    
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
      }
    );
  },

  updateRequestStatus: (req, res) => {
    const requestId = req.params.id;
    const { status, approvalId, rejectionReason } = req.body;
    
    if (!status) return res.status(400).json({ error: 'Status is required' });

    console.log(`Updating request ${requestId} to status: ${status}`);

    db.query(
      'SELECT assetId FROM requests WHERE id = ?',
      [requestId],
      (error, requestResults) => {
        if (error) {
          console.error('Error finding request:', error);
          return res.status(500).json({ error: error.message });
        }
        
        if (requestResults.length === 0) {
          return res.status(404).json({ error: 'Request not found' });
        }

        const assetId = requestResults[0].assetId;
        console.log(`Found assetId: ${assetId} for request ${requestId}`);

        let updateQuery = 'UPDATE requests SET status = ?, approvalId = ? WHERE id = ?';
        let queryParams = [status, approvalId, requestId];

        if (status === 'rejected' && rejectionReason) {
          updateQuery = 'UPDATE requests SET status = ?, approvalId = ?, rejectionReason = ? WHERE id = ?';
          queryParams = [status, approvalId, rejectionReason, requestId];
          console.log(`Rejection reason: ${rejectionReason}`);
        }

        db.query(updateQuery, queryParams, (error, results) => {
          if (error) {
            console.error('Error updating request:', error);
            return res.status(500).json({ error: error.message });
          }

          let assetStatus;
          if (status === 'borrowed') {
            assetStatus = 'borrowed';
          } else if (status === 'rejected') {
            assetStatus = 'available'; // Change back to available when rejected
          } else if (status === 'pending') {
            assetStatus = 'pending';
          }

          console.log(`Updating asset ${assetId} status to: ${assetStatus}`);

          if (assetStatus) {
            db.query(
              'UPDATE assets SET status = ? WHERE id = ?',
              [assetStatus, assetId],
              (assetError) => {
                if (assetError) {
                  console.error('Failed to update asset status:', assetError);
                  return res.status(500).json({ error: 'Failed to update asset status' });
                }
                
                console.log(`Successfully updated asset ${assetId} status to ${assetStatus}`);
                res.json({ 
                  message: 'Request updated successfully',
                  assetStatus: assetStatus
                });
              }
            );
          } else {
            res.json({ message: 'Request updated successfully' });
          }
        });
      }
    );
  },

  deleteRequest: (req, res) => {
    const requestId = req.params.id;
    
    db.query(
      'SELECT assetId FROM requests WHERE id = ?',
      [requestId],
      (error, requestResults) => {
        if (error) return res.status(500).json({ error: error.message });
        
        if (requestResults.length > 0) {
          const assetId = requestResults[0].assetId;
          
          db.query(
            'UPDATE assets SET status = "available" WHERE id = ?',
            [assetId],
            (assetError) => {
              if (assetError) {
                console.error('Failed to update asset status:', assetError);
              }
              
              db.query('DELETE FROM requests WHERE id = ?', [requestId], (deleteError, results) => {
                if (deleteError) return res.status(500).json({ error: deleteError.message });
                res.json({ message: 'Request deleted successfully' });
              });
            }
          );
        } else {
          db.query('DELETE FROM requests WHERE id = ?', [requestId], (deleteError, results) => {
            if (deleteError) return res.status(500).json({ error: deleteError.message });
            res.json({ message: 'Request deleted successfully' });
          });
        }
      }
    );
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