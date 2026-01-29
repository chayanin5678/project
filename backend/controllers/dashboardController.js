/**
 * Dashboard Controller
 * จัดการข้อมูลสรุปสำหรับ Dashboard
 */

const db = require('../config/database');
const depreciationService = require('../services/depreciationService');

class DashboardController {
  async getStatistics(req, res) {
    try {
      const departmentId = req.query.department_id || null;
      
      // สถิติพื้นฐาน
      let query = 'SELECT COUNT(*) as total FROM equipment WHERE status = "active"';
      let params = [];
      
      if (departmentId) {
        query += ' AND department_id = ?';
        params.push(departmentId);
      }
      
      const [totalResult] = await db.query(query, params);
      const totalEquipment = totalResult[0].total;
      
      // จำนวนครุภัณฑ์แต่ละสถานะ
      query = 'SELECT status, COUNT(*) as count FROM equipment';
      params = [];
      
      if (departmentId) {
        query += ' WHERE department_id = ?';
        params.push(departmentId);
      }
      
      query += ' GROUP BY status';
      const [statusResult] = await db.query(query, params);
      
      // มูลค่ารวม (คำนวณแบบ real-time) - นับทุกสถานะยกเว้น disposed
      query = 'SELECT * FROM equipment WHERE status != "disposed"';
      params = [];
      
      if (departmentId) {
        query += ' AND department_id = ?';
        params.push(departmentId);
      }
      
      const [activeEquipment] = await db.query(query, params);
      
      let totalPurchaseValue = 0;
      let totalCurrentValue = 0;
      
      activeEquipment.forEach(item => {
        totalPurchaseValue += parseFloat(item.purchase_price || 0);
        const depreciation = depreciationService.calculateFullDepreciation(item);
        totalCurrentValue += depreciation.currentValue;
      });
      
      // ครุภัณฑ์ที่ใกล้หมดอายุ (เหลือน้อยกว่า 1 ปี)
      query = `
        SELECT e.*, d.name as department_name
        FROM equipment e
        LEFT JOIN departments d ON e.department_id = d.id
        WHERE e.status = 'active'
      `;
      params = [];
      
      if (departmentId) {
        query += ' AND e.department_id = ?';
        params.push(departmentId);
      }
      
      const [equipmentResult] = await db.query(query, params);
      
      const expiringEquipment = equipmentResult.filter(item => {
        const remaining = depreciationService.calculateRemainingYears(item.useful_life_years, item.purchase_date);
        return remaining < 1 && remaining >= 0;
      });
      
      const fullyDepreciated = equipmentResult.filter(item => {
        return depreciationService.isFullyDepreciated(item.useful_life_years, item.purchase_date);
      });
      
      // การตรวจนับที่กำลังดำเนินการ
      query = `
        SELECT COUNT(*) as count 
        FROM annual_inspections 
        WHERE status IN ('planning', 'in_progress')
      `;
      params = [];
      
      if (departmentId) {
        query += ' AND department_id = ?';
        params.push(departmentId);
      }
      
      const [inspectionResult] = await db.query(query, params);
      
      res.json({
        success: true,
        data: {
          total_equipment: totalEquipment,
          status_breakdown: statusResult,
          total_purchase_value: totalPurchaseValue,
          total_current_value: totalCurrentValue,
          expiring_soon_count: expiringEquipment.length,
          fully_depreciated_count: fullyDepreciated.length,
          active_inspections: inspectionResult[0].count,
          expiring_equipment: expiringEquipment.slice(0, 10), // แสดงแค่ 10 รายการแรก
          fully_depreciated_equipment: fullyDepreciated.slice(0, 10)
        }
      });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  }

  async getDepartments(req, res) {
    try {
      const [departments] = await db.query('SELECT * FROM departments ORDER BY name');
      res.json({ success: true, data: departments });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  }

  async getUsers(req, res) {
    try {
      const [users] = await db.query(`
        SELECT u.*, d.name as department_name 
        FROM users u 
        LEFT JOIN departments d ON u.department_id = d.id 
        ORDER BY u.name
      `);
      res.json({ success: true, data: users });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  }

  async getLocations(req, res) {
    try {
      const departmentId = req.query.department_id || null;
      let query = `
        SELECT l.*, d.name as department_name 
        FROM locations l 
        LEFT JOIN departments d ON l.department_id = d.id
      `;
      const params = [];
      
      if (departmentId) {
        query += ' WHERE l.department_id = ?';
        params.push(departmentId);
      }
      
      query += ' ORDER BY l.room_name';
      
      const [locations] = await db.query(query, params);
      res.json({ success: true, data: locations });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  }
}

module.exports = new DashboardController();
