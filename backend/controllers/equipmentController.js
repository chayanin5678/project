/**
 * Equipment Controller
 * จัดการ HTTP Requests - ห้ามมี Business Logic ในนี้
 */

const equipmentService = require('../services/equipmentService');

class EquipmentController {
  async getAll(req, res) {
    try {
      const filters = {
        department_id: req.query.department_id,
        status: req.query.status
      };
      
      const equipment = await equipmentService.getAllEquipment(filters);
      res.json({ success: true, data: equipment });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  }

  async getById(req, res) {
    try {
      const equipment = await equipmentService.getEquipmentById(req.params.id);
      
      if (!equipment) {
        return res.status(404).json({ success: false, error: 'Equipment not found' });
      }
      
      res.json({ success: true, data: equipment });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  }

  async create(req, res) {
    try {
      const equipment = await equipmentService.createEquipment(req.body);
      res.status(201).json({ success: true, data: equipment });
    } catch (error) {
      res.status(400).json({ success: false, error: error.message });
    }
  }

  async update(req, res) {
    try {
      const equipment = await equipmentService.updateEquipment(req.params.id, req.body);
      res.json({ success: true, data: equipment });
    } catch (error) {
      res.status(400).json({ success: false, error: error.message });
    }
  }

  async delete(req, res) {
    try {
      const result = await equipmentService.deleteEquipment(req.params.id);
      res.json(result);
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  }

  async getHistory(req, res) {
    try {
      const history = await equipmentService.getEquipmentHistory(req.params.id);
      res.json({ success: true, data: history });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  }

  async updateAllValues(req, res) {
    try {
      const result = await equipmentService.updateAllCurrentValues();
      res.json(result);
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  }
}

module.exports = new EquipmentController();
