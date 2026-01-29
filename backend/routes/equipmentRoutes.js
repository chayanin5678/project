const express = require('express');
const router = express.Router();
const equipmentController = require('../controllers/equipmentController');

// ดึงอุปกรณ์ทั้งหมด 
router.get('/', equipmentController.getAll);

// ดึงอุปกรณ์ตาม ID
router.get('/:id', equipmentController.getById);

// สร้างอุปกรณ์ใหม่
router.post('/', equipmentController.create);

// อัปเดตอุปกรณ์
router.put('/:id', equipmentController.update);

// ลบอุปกรณ์
router.delete('/:id', equipmentController.delete);

// ดึงประวัติอุปกรณ์
router.get('/:id/history', equipmentController.getHistory);

// อัปเดตค่าปัจจุบันของอุปกรณ์ทั้งหมด (แบบกลุ่ม)
router.post('/update-values', equipmentController.updateAllValues);

module.exports = router;
