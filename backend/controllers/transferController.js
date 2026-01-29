/**
 * Transfer Controller
 * จัดการการโอนย้ายครุภัณฑ์
 */

const equipmentService = require('../services/equipmentService');

class TransferController {
  async transferUser(req, res) {
    try {
      const { equipment_id, to_user_id, notes, created_by } = req.body;
      
      if (!equipment_id || !to_user_id) {
        return res.status(400).json({ 
          success: false, 
          error: 'equipment_id and to_user_id are required' 
        });
      }
      
      const equipment = await equipmentService.transferResponsibility(
        equipment_id, 
        to_user_id, 
        notes, 
        created_by || 1
      );
      
      res.json({ success: true, data: equipment });
    } catch (error) {
      res.status(400).json({ success: false, error: error.message });
    }
  }

  async transferLocation(req, res) {
    try {
      const { equipment_id, to_location_id, notes, created_by } = req.body;
      
      if (!equipment_id || !to_location_id) {
        return res.status(400).json({ 
          success: false, 
          error: 'equipment_id and to_location_id are required' 
        });
      }
      
      const equipment = await equipmentService.transferLocation(
        equipment_id, 
        to_location_id, 
        notes, 
        created_by || 1
      );
      
      res.json({ success: true, data: equipment });
    } catch (error) {
      res.status(400).json({ success: false, error: error.message });
    }
  }
}

module.exports = new TransferController();
