const express = require('express');
const {updateFAQsSection, createFAQ,getFAQsContent, updateFAQ,deleteFAQ} = require('../controllers/FAQsController');
const { authenticate } = require('../middlewares/middleware');
const multer = require('multer');  
const upload = multer(); 
const router = express.Router();

router.put('/updateSection',authenticate, upload.none(), updateFAQsSection);
router.post('/add', authenticate, upload.none(), createFAQ);
router.put('/update', authenticate, upload.none(), updateFAQ);
router.delete('/delete', authenticate, deleteFAQ);
router.get('/', authenticate, getFAQsContent);

module.exports = router;
