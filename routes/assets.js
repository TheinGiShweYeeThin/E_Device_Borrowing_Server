const express = require('express');
const router = express.Router();
const assetsController = require('../controllers/assetsController');

router.get('/', assetsController.getAllAssets);                
router.get('/category/:category', assetsController.getAssetsByCategory); 
router.get('/:id', assetsController.getAssetById);    
         
//staff only routes               
router.put('/:id', assetsController.updateAsset);                      
router.delete('/:id', assetsController.deleteAsset);         

router.post('/',assetsController.uploadMiddleware,assetsController.createAsset);
router.get('/staff', assetsController.getStaffAssets);

module.exports = router;