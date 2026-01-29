const express = require('express');
const router = express.Router();
const aiController = require('../controllers/aiController');

// วิเคราหะห์งบประมาณ
router.post('/analyze', aiController.analyzeBudget);

// ดึงคำแนะนำงบประมาณ
router.get('/recommendations', aiController.getRecommendations);

module.exports = router;
