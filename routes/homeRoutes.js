const express = require('express');
const {updateHome,uploadHomeImages,deleteImage,getHomeContent } = require('../controllers/HomeController');
const { authenticate } = require('../middlewares/middleware');
const multer = require('multer');  
const upload = multer(); 
const router = express.Router();

router.put('/update',authenticate, updateHome);
router.post('/images', authenticate, uploadHomeImages);
// router.post('/imageUrls', upload.none(), saveImages);
router.get('/', authenticate, getHomeContent);
//update api to delte method not keep it to post...........................
router.delete('/deleteImage',authenticate, deleteImage);

module.exports = router;