const express = require('express');
const router = express.Router();
const transferController = require('../controllers/transferController');

// มอบสิทธิ์การย้ายครุภัณฑ์ให้ผู้ใช้
router.post('/user', transferController.transferUser);

// มอบสิทธิ์การย้ายครุภัณฑ์ให้สถานที่
router.post('/location', transferController.transferLocation);

module.exports = router;
