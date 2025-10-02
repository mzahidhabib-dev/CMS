const express = require('express');
const bodyParser = require('body-parser');
require('dotenv').config(); // Load environment variables
require('./config/db'); // Initialize DB connection
const path = require('path');
const cors = require('cors');
const authRoutes = require('./routes/authRoutes');
const menuRoutes = require('./routes/menuRoutes');
const homeRoutes = require('./routes/homeRoutes');
const featureRoutes = require('./routes/featureRoutes');
const partnerRoutes = require('./routes/partnerRoutes');
const mobileAppRoutes = require('./routes/mobilePagesRoutes');
const risingStarRoutes = require('./routes/risingStarRoutes');
const FAQsRoutes = require('./routes/faqsRoutes');
const videoRoutes = require('./routes/videosRoutes');
const pricingRoutes = require('./routes/PricingRoutes');
const footerRoutes = require('./routes/footerRoutes');

const app = express();
app.use(cors()); // ✅ FIXED
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

const PORT = process.env.PORT || 3000;

// Middleware
app.use(bodyParser.json());


app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

app.get("/check", (req, res) => {
  res.send("✅ Backend is working on port 3000");
});

// Routes
app.use('/api/admin', authRoutes);
app.use('/api/menu', menuRoutes);
app.use('/api/home', homeRoutes);
app.use('/api/features', featureRoutes);
app.use('/api/partner', partnerRoutes);
app.use('/api/mobileApp', mobileAppRoutes);
app.use('/api/risingStar', risingStarRoutes);
app.use('/api/FAQs', FAQsRoutes);
app.use('/api/video', videoRoutes);
app.use('/api/pricing', pricingRoutes);
app.use('/api/footer', footerRoutes);


// Test routes
app.get('/', (req, res) => {
  res.json({ message: 'Hello from backend!' });
});



// Start server
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
