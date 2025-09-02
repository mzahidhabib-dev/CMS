const express = require('express');
const {uploadMenuImage,updateMenu,toggleButtonVisibility,getMenuData  } = require('../controllers/MenuController');
const { authenticate } = require('../middlewares/middleware');
const multer = require('multer');  
const upload = multer(); 
const router = express.Router();

router.post('/top-img', authenticate, uploadMenuImage);
router.put('/topBar', authenticate, updateMenu);
// router.post('/menuBar',  upload.none(), updateMenuBar);
router.put('/buttonVisibility', authenticate, toggleButtonVisibility);
router.get('/', authenticate,getMenuData);

module.exports = router;
