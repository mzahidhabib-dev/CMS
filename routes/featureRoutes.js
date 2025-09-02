const express = require('express');
const {updateFeature,uploadFeatureIcon,createFeatureCard,getAllFeatureCards,
    updateFeatureCard,deleteFeatureCard
 } = require('../controllers/FeaturesController');
const { authenticate } = require('../middlewares/middleware');
const multer = require('multer');  
const upload = multer(); 
const router = express.Router();

router.put('/update',authenticate, upload.none(), updateFeature);
router.post('/icon', authenticate,uploadFeatureIcon);
router.post('/add',authenticate, upload.none(),createFeatureCard);
router.put('/updateCard',authenticate, upload.none(),updateFeatureCard);
router.delete('/delete',authenticate, upload.none(),deleteFeatureCard);
router.get('/',authenticate, getAllFeatureCards);



module.exports = router;