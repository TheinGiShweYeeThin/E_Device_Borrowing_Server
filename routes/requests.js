const express = require('express');
const requestsController = require('../controllers/requestsController');

const router = express.Router();

router.get('/', requestsController.getAllRequests);
router.get('/user/:userId', requestsController.getRequestsByUser);
router.get('/user/:userId/today', requestsController.getTodayRequestsByUser); // New endpoint
router.post('/', requestsController.createRequest);
router.put('/:id', requestsController.updateRequestStatus);
router.delete('/:id', requestsController.deleteRequest);

module.exports = router;