

const express = require('express');
const router = express.Router();
const inspectionController = require('../controllers/inspectionController');

// สร้างการตรวจนับประจำปีใหม่
router.post('/', inspectionController.createInspection);

// ดึงรายการตรวจนับทั้งหมด
router.get('/', inspectionController.getAllInspections);

// ดึงข้อมูลการตรวจนับตาม ID
router.get('/:id', inspectionController.getInspectionById);

// ดึงรายการครุภัณฑ์ที่ต้องตรวจนับ
router.get('/:id/items', inspectionController.getInspectionItems);

// อัปเดตสถานะการตรวจสอบของครุภัณฑ์
router.put('/:id/items', inspectionController.updateInspectionItem);

// อัปเดตสถานะการตรวจสอบแบบ กลุ่ม
router.put('/:id/items/batch', inspectionController.batchUpdateItems);

// อัปเดตสถานะการตรวจนับ
router.put('/:id/status', inspectionController.updateStatus);

module.exports = router;
