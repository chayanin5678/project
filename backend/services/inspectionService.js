/**
 * Inspection Service Module
 * จัดการระบบการตรวจนับครุภัณฑ์ประจำปี
 */

const db = require('../config/database');

class InspectionService {
  /**
   * สร้างการตรวจนับประจำปีใหม่
   */
  async createAnnualInspection(year, departmentId, startDate, endDate) {
    // ตรวจสอบว่ามีการตรวจนับปีนี้แล้วหรือไม่
    const [existing] = await db.query(
      'SELECT id FROM annual_inspections WHERE inspection_year = ? AND department_id = ?',
      [year, departmentId]
    );
    
    if (existing.length > 0) {
      throw new Error('Annual inspection for this year and department already exists');
    }
    
    // สร้างการตรวจนับ
    const [result] = await db.query(`
      INSERT INTO annual_inspections (inspection_year, department_id, start_date, end_date, status)
      VALUES (?, ?, ?, ?, 'planning')
    `, [year, departmentId, startDate, endDate]);
    
    const inspectionId = result.insertId;
    
    // เพิ่มรายการครุภัณฑ์ทั้งหมดของแผนกนั้นเข้าไปใน inspection_items
    await db.query(`
      INSERT INTO inspection_items (inspection_id, equipment_id)
      SELECT ?, id FROM equipment 
      WHERE department_id = ? AND status = 'active'
    `, [inspectionId, departmentId]);
    
    return await this.getInspectionById(inspectionId);
  }

  /**
   * ดึงข้อมูลการตรวจนับตาม ID
   */
  async getInspectionById(id) {
    const [rows] = await db.query(`
      SELECT ai.*, d.name as department_name,
             COUNT(DISTINCT CASE WHEN e.department_id = ai.department_id THEN ii.id END) as total_items,
             SUM(CASE WHEN e.department_id = ai.department_id AND ii.check_status = 'found' THEN 1 ELSE 0 END) as found_count,
             SUM(CASE WHEN e.department_id = ai.department_id AND ii.check_status = 'not_found' THEN 1 ELSE 0 END) as not_found_count,
             SUM(CASE WHEN e.department_id = ai.department_id AND ii.check_status = 'damaged' THEN 1 ELSE 0 END) as damaged_count,
             SUM(CASE WHEN e.department_id = ai.department_id AND ii.check_status IS NULL THEN 1 ELSE 0 END) as unchecked_count
      FROM annual_inspections ai
      LEFT JOIN departments d ON ai.department_id = d.id
      LEFT JOIN inspection_items ii ON ai.id = ii.inspection_id
      LEFT JOIN equipment e ON ii.equipment_id = e.id
      WHERE ai.id = ?
      GROUP BY ai.id
    `, [id]);
    
    if (rows.length === 0) {
      return null;
    }
    
    return rows[0];
  }

  /**
   * ดึงรายการครุภัณฑ์ที่ต้องตรวจนับ
   */
  async getInspectionItems(inspectionId, filters = {}) {
    // ดึงแผนกของการตรวจนับนี้
    const [inspection] = await db.query(
      'SELECT department_id FROM annual_inspections WHERE id = ?',
      [inspectionId]
    );
    
    if (inspection.length === 0) {
      return [];
    }
    
    const departmentId = inspection[0].department_id;
    
    // เพิ่มครุภัณฑ์ที่ยังไม่อยู่ใน inspection_items เข้าไปอัตโนมัติ
    await db.query(`
      INSERT IGNORE INTO inspection_items (inspection_id, equipment_id)
      SELECT ?, id 
      FROM equipment 
      WHERE department_id = ? AND status = 'active'
      AND id NOT IN (SELECT equipment_id FROM inspection_items WHERE inspection_id = ?)
    `, [inspectionId, departmentId, inspectionId]);
    
    // ดึงรายการครุภัณฑ์ทั้งหมด
    let query = `
      SELECT ii.*, 
             e.equipment_code, e.name as equipment_name, e.purchase_date, e.purchase_price,
             u.name as responsible_user_name,
             l.room_name as location_name,
             d.name as department_name,
             checker.name as checked_by_name
      FROM inspection_items ii
      JOIN equipment e ON ii.equipment_id = e.id
      LEFT JOIN users u ON e.responsible_user_id = u.id
      LEFT JOIN locations l ON e.location_id = l.id
      LEFT JOIN departments d ON e.department_id = d.id
      LEFT JOIN users checker ON ii.checked_by = checker.id
      WHERE ii.inspection_id = ? AND e.department_id = ?
    `;
    
    const params = [inspectionId, departmentId];
    
    if (filters.check_status) {
      if (filters.check_status === 'unchecked') {
        query += ' AND ii.check_status IS NULL';
      } else {
        query += ' AND ii.check_status = ?';
        params.push(filters.check_status);
      }
    }
    
    if (filters.location_id) {
      query += ' AND e.location_id = ?';
      params.push(filters.location_id);
    }
    
    query += ' ORDER BY d.name, e.equipment_code';
    
    const [rows] = await db.query(query, params);
    return rows;
  }

  /**
   * อัพเดทสถานะการตรวจนับ
   */
  async updateInspectionItem(inspectionId, equipmentId, checkStatus, notes, checkedBy) {
    await db.query(`
      UPDATE inspection_items
      SET check_status = ?, notes = ?, checked_by = ?, checked_at = NOW()
      WHERE inspection_id = ? AND equipment_id = ?
    `, [checkStatus, notes, checkedBy, inspectionId, equipmentId]);
    
    // ถ้าเป็น damaged ให้อัพเดทสถานะครุภัณฑ์ด้วย
    if (checkStatus === 'damaged') {
      await db.query(`
        UPDATE equipment SET status = 'damaged' WHERE id = ?
      `, [equipmentId]);
    }
    
    return { success: true };
  }

  /**
   * อัพเดทสถานะการตรวจนับหลายรายการพร้อมกัน
   */
  async batchUpdateInspectionItems(inspectionId, items, checkedBy) {
    for (const item of items) {
      await this.updateInspectionItem(
        inspectionId,
        item.equipment_id,
        item.check_status,
        item.notes || null,
        checkedBy
      );
    }
    
    return { success: true, updated: items.length };
  }

  /**
   * เปลี่ยนสถานะการตรวจนับ
   */
  async updateInspectionStatus(inspectionId, status) {
    await db.query(`
      UPDATE annual_inspections SET status = ? WHERE id = ?
    `, [status, inspectionId]);
    
    return await this.getInspectionById(inspectionId);
  }

  /**
   * ดึงรายการตรวจนับทั้งหมด
   */
  async getAllInspections(filters = {}) {
    let query = `
      SELECT ai.*, d.name as department_name,
             COUNT(DISTINCT CASE WHEN e.department_id = ai.department_id THEN ii.id END) as total_items,
             SUM(CASE WHEN e.department_id = ai.department_id AND ii.check_status IS NOT NULL THEN 1 ELSE 0 END) as checked_count
      FROM annual_inspections ai
      LEFT JOIN departments d ON ai.department_id = d.id
      LEFT JOIN inspection_items ii ON ai.id = ii.inspection_id
      LEFT JOIN equipment e ON ii.equipment_id = e.id
      WHERE 1=1
    `;
    
    const params = [];
    
    if (filters.year) {
      query += ' AND ai.inspection_year = ?';
      params.push(filters.year);
    }
    
    if (filters.department_id) {
      query += ' AND ai.department_id = ?';
      params.push(filters.department_id);
    }
    
    if (filters.status) {
      query += ' AND ai.status = ?';
      params.push(filters.status);
    }
    
    query += ' GROUP BY ai.id ORDER BY ai.inspection_year DESC, ai.created_at DESC';
    
    const [rows] = await db.query(query, params);
    return rows;
  }

  /**
   * สร้างรายงานการตรวจนับ
   */
  async generateInspectionReport(inspectionId) {
    const inspection = await this.getInspectionById(inspectionId);
    if (!inspection) {
      throw new Error('Inspection not found');
    }
    
    const items = await this.getInspectionItems(inspectionId);
    
    const summary = {
      inspection_info: inspection,
      items,
      statistics: {
        total: inspection.total_items,
        found: inspection.found_count,
        not_found: inspection.not_found_count,
        damaged: inspection.damaged_count,
        unchecked: inspection.unchecked_count,
        completion_percentage: inspection.total_items > 0 
          ? ((inspection.total_items - inspection.unchecked_count) / inspection.total_items * 100).toFixed(2)
          : 0
      }
    };
    
    return summary;
  }

  /**
   * ดึงรายการแผนกที่มีครุภัณฑ์ในการตรวจนับนี้
   */
  async getDepartmentsInInspection(inspectionId) {
    const [rows] = await db.query(`
      SELECT DISTINCT d.id, d.name, d.code
      FROM departments d
      INNER JOIN equipment e ON d.id = e.department_id
      INNER JOIN inspection_items ii ON e.id = ii.equipment_id
      WHERE ii.inspection_id = ?
      ORDER BY d.name
    `, [inspectionId]);
    return rows;
  }
}

module.exports = new InspectionService();
