const express = require('express');
const historyController = require('../controllers/historyController');

const router = express.Router();

router.get('/', historyController.getAllHistory);
router.get('/user/:userId', historyController.getHistoryByUser);
router.post('/', historyController.addToHistory);

module.exports = router;