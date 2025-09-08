const express = require('express');
const {updateVideosSection,uploadVideos,getAllVideosSection,deleteVideo } = require('../controllers/VideosController');
const { authenticate } = require('../middlewares/middleware');
const multer = require('multer');  
const upload = multer(); 
const router = express.Router();

router.put('/update',authenticate, upload.none(),updateVideosSection);
router.post('/upload',authenticate,uploadVideos);
// router.post('/videoUrls', upload.none(),saveVideos);
router.delete('/delete/:id', authenticate,upload.none(),deleteVideo);
router.get('/',authenticate,getAllVideosSection);

module.exports = router;