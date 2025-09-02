  const express = require('express');
    const {updateRisingStar,getRisingStarContent} = require('../controllers/RisingStarController');
    const { authenticate } = require('../middlewares/middleware');
    const multer = require('multer');  
    const upload = multer(); 
    const router = express.Router();
    
    router.put('/update', upload.none(),authenticate,updateRisingStar);
    router.get('/', upload.none(),authenticate,getRisingStarContent);
 
    module.exports = router;