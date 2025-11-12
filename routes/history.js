const express = require('express');
const router = express.Router();
const historyController = require('../controllers/historyController');

router.get('/', historyController.getAllHistory);
router.get('/user/:userId', historyController.getHistoryByUser);
router.get('/staff', historyController.getHistoryStaff);
router.get('/:id', historyController.getHistoryById);
router.post('/', historyController.addToHistory);
router.put('/:id', historyController.updateHistory);
router.delete('/:id', historyController.deleteHistory);


module.exports = router;