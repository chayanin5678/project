/**
 * Inspection Controller
 * จัดการระบบตรวจนับครุภัณฑ์ประจำปี
 */

const inspectionService = require('../services/inspectionService');

class InspectionController {
  async createInspection(req, res) {
    try {
      const { year, department_id, start_date, end_date } = req.body;
      
      if (!year || !department_id) {
        return res.status(400).json({ 
          success: false, 
          error: 'year and department_id are required' 
        });
      }
      
      const inspection = await inspectionService.createAnnualInspection(
        year, 
        department_id, 
        start_date, 
        end_date
      );
      
      res.status(201).json({ success: true, data: inspection });
    } catch (error) {
      res.status(400).json({ success: false, error: error.message });
    }
  }

  async getAllInspections(req, res) {
    try {
      const filters = {
        year: req.query.year,
        department_id: req.query.department_id,
        status: req.query.status
      };
      
      const inspections = await inspectionService.getAllInspections(filters);
      res.json({ success: true, data: inspections });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  }

  async getInspectionById(req, res) {
    try {
      const inspection = await inspectionService.getInspectionById(req.params.id);
      
      if (!inspection) {
        return res.status(404).json({ success: false, error: 'Inspection not found' });
      }
      
      res.json({ success: true, data: inspection });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  }

  async getInspectionItems(req, res) {
    try {
      const filters = {
        check_status: req.query.check_status,
        location_id: req.query.location_id
      };
      
      const items = await inspectionService.getInspectionItems(req.params.id, filters);
      const departments = await inspectionService.getDepartmentsInInspection(req.params.id);
      
      res.json({ 
        success: true, 
        data: items,
        departments: departments 
      });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  }

  async updateInspectionItem(req, res) {
    try {
      const { equipment_id, check_status, notes, checked_by } = req.body;
      
      if (!equipment_id || !check_status) {
        return res.status(400).json({ 
          success: false, 
          error: 'equipment_id and check_status are required' 
        });
      }
      
      const result = await inspectionService.updateInspectionItem(
        req.params.id,
        equipment_id,
        check_status,
        notes,
        checked_by || 1
      );
      
      res.json(result);
    } catch (error) {
      res.status(400).json({ success: false, error: error.message });
    }
  }

  async batchUpdateItems(req, res) {
    try {
      const { items, checked_by } = req.body;
      
      if (!items || !Array.isArray(items)) {
        return res.status(400).json({ 
          success: false, 
          error: 'items array is required' 
        });
      }
      
      const result = await inspectionService.batchUpdateInspectionItems(
        req.params.id,
        items,
        checked_by || 1
      );
      
      res.json(result);
    } catch (error) {
      res.status(400).json({ success: false, error: error.message });
    }
  }

  async updateStatus(req, res) {
    try {
      const { status } = req.body;
      
      if (!status) {
        return res.status(400).json({ success: false, error: 'status is required' });
      }
      
      const inspection = await inspectionService.updateInspectionStatus(req.params.id, status);
      res.json({ success: true, data: inspection });
    } catch (error) {
      res.status(400).json({ success: false, error: error.message });
    }
  }

  async generateReport(req, res) {
    try {
      const report = await inspectionService.generateInspectionReport(req.params.id);
      res.json({ success: true, data: report });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  }
}

module.exports = new InspectionController();
