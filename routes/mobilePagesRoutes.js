    const express = require('express');
    const {updateMobilePage,uploadMobileAppImages,deleteMobileAppImage,getMobileAppContent } = require('../controllers/MobilePagesController');
    const { authenticate } = require('../middlewares/middleware');
    const multer = require('multer');  
    const upload = multer(); 
    const router = express.Router();
    
    router.put('/update',authenticate, upload.none(),updateMobilePage);
    router.post('/images',authenticate,uploadMobileAppImages);
    router.get('/',authenticate,getMobileAppContent);
    router.delete('/delete',authenticate, upload.none(),deleteMobileAppImage);

    module.exports = router;