const express = require('express');
const router = express.Router();
const requestsController = require('../controllers/requestsController');

router.get('/student/:userId/requests', requestsController.getStudentRequests); 
router.get('/student/:userId/history', requestsController.getStudentHistory);   
router.post('/', requestsController.createRequest); 
router.get('/user/:userId/today', requestsController.getStudentTodayRequests);

router.get('/lecturer/:lecturerId/history', requestsController.getLecturerHistory);
router.get('/pending', requestsController.getPendingRequests); 
router.put('/:id/approve-reject', requestsController.approveOrRejectRequest); 

router.get('/staff/history', requestsController.getAllHistory);
router.get('/borrowed', requestsController.getBorrowedRequests); 
router.delete('/:id', requestsController.deleteRequest); 




router.put('/:id', requestsController.approveOrRejectRequest);
router.get('/returning', requestsController.getReturningRequests);
router.put('/return/:id', requestsController.processReturn);

module.exports = router;