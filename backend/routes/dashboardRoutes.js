const express = require('express');
const router = express.Router();
const dashboardController = require('../controllers/dashboardController');

// ดึงสถิติหลัก
router.get('/statistics', dashboardController.getStatistics);

// ดึงแผนกทั้งหมด
router.get('/departments', dashboardController.getDepartments);

// ดึงผู้ใช้ทั้งหมด
router.get('/users', dashboardController.getUsers);

// ดึงสถานที่ทั้งหมด
router.get('/locations', dashboardController.getLocations);

module.exports = router;
