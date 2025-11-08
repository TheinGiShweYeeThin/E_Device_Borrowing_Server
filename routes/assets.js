const express = require('express');
const router = express.Router();
const assetsController = require('../controllers/assetsController');

router.get('/', assetsController.getAllAssets);                
router.get('/category/:category', assetsController.getAssetsByCategory); 
router.get('/:id', assetsController.getAssetById);    
         
//sraff only routes
router.post('/', assetsController.addAsset);                    
router.put('/:id', assetsController.updateAsset);                
router.patch('/:id/disable', assetsController.disableAsset);      
router.patch('/:id/enable', assetsController.enableAsset);       
router.delete('/:id', assetsController.deleteAsset);              

module.exports = router;