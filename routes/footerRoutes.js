const express = require('express');
const {updateFooter,uploadFooterImage,getFooterContent,deleteSocialLink,updateSocialLink,addSocialLink } = require('../controllers/FooterController');
const { authenticate } = require('../middlewares/middleware');
const multer = require('multer');  
const upload = multer(); 
const router = express.Router();

router.put('/update',authenticate, upload.none(),updateFooter);
router.post('/upload',authenticate,uploadFooterImage);
router.post('/add', upload.none(),addSocialLink);
router.put('/edit',authenticate, upload.none(),updateSocialLink);
router.delete('/delete',authenticate, upload.none(),deleteSocialLink);
router.get('/', authenticate,getFooterContent);

module.exports = router;