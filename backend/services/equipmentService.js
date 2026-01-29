/**
 * Equipment Service Module
 * จัดการ Business Logic เกี่ยวกับครุภัณฑ์
 */

const db = require('../config/database');
const depreciationService = require('./depreciationService');

class EquipmentService {
  /**
   * ดึงข้อมูลครุภัณฑ์ทั้งหมด
   */
  async getAllEquipment(filters = {}) {
    let query = `
      SELECT e.*, 
             DATE_FORMAT(e.purchase_date, '%Y-%m-%d') as purchase_date,
             u.name as responsible_user_name,
             l.room_name as location_name,
             d.name as department_name
      FROM equipment e
      LEFT JOIN users u ON e.responsible_user_id = u.id
      LEFT JOIN locations l ON e.location_id = l.id
      LEFT JOIN departments d ON e.department_id = d.id
      WHERE 1=1
    `;
    
    const params = [];
    
    if (filters.department_id) {
      query += ' AND e.department_id = ?';
      params.push(filters.department_id);
    }
    
    if (filters.status) {
      query += ' AND e.status = ?';
      params.push(filters.status);
    }
    
    query += ' ORDER BY e.created_at DESC';
    
    const [rows] = await db.query(query, params);
    
    // คำนวณค่าเสื่อมราคาให้แต่ละรายการ
    const equipmentWithDepreciation = rows.map(item => {
      const depreciation = depreciationService.calculateFullDepreciation(item);
      return {
        ...item,
        depreciation
      };
    });
    
    return equipmentWithDepreciation;
  }

  /**
   * ดึงข้อมูลครุภัณฑ์ตาม ID
   */
  async getEquipmentById(id) {
    const [rows] = await db.query(`
      SELECT e.*, 
             DATE_FORMAT(e.purchase_date, '%Y-%m-%d') as purchase_date,
             u.name as responsible_user_name,
             l.room_name as location_name,
             d.name as department_name
      FROM equipment e
      LEFT JOIN users u ON e.responsible_user_id = u.id
      LEFT JOIN locations l ON e.location_id = l.id
      LEFT JOIN departments d ON e.department_id = d.id
      WHERE e.id = ?
    `, [id]);
    
    if (rows.length === 0) {
      return null;
    }
    
    const equipment = rows[0];
    const depreciation = depreciationService.calculateFullDepreciation(equipment);
    
    return {
      ...equipment,
      depreciation
    };
  }

  /**
   * สร้างครุภัณฑ์ใหม่
   */
  async createEquipment(data) {
    const { equipment_code, name, description, purchase_date, purchase_price, 
            useful_life_years, responsible_user_id, location_id, department_id } = data;
    
    // คำนวณมูลค่าปัจจุบัน
    const current_value = depreciationService.calculateCurrentValue(
      purchase_price, 
      useful_life_years, 
      purchase_date
    );
    
    const [result] = await db.query(`
      INSERT INTO equipment (equipment_code, name, description, purchase_date, purchase_price, 
                            useful_life_years, current_value, responsible_user_id, location_id, department_id, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active')
    `, [equipment_code, name, description, purchase_date, purchase_price, 
        useful_life_years, current_value, responsible_user_id, location_id, department_id]);
    
    // บันทึก Log
    await this.logEquipmentHistory(result.insertId, 'created', {}, data.created_by || 1);
    
    return await this.getEquipmentById(result.insertId);
  }

  /**
   * อัพเดทครุภัณฑ์
   */
  async updateEquipment(id, data) {
    const existing = await this.getEquipmentById(id);
    if (!existing) {
      throw new Error('Equipment not found');
    }
    
    const { name, description, purchase_date, purchase_price, useful_life_years, 
            responsible_user_id, location_id, department_id, status } = data;
    
    // คำนวณมูลค่าปัจจุบันใหม่
    const current_value = depreciationService.calculateCurrentValue(
      purchase_price || existing.purchase_price, 
      useful_life_years || existing.useful_life_years, 
      purchase_date || existing.purchase_date
    );
    
    await db.query(`
      UPDATE equipment 
      SET name = COALESCE(?, name),
          description = COALESCE(?, description),
          purchase_date = COALESCE(?, purchase_date),
          purchase_price = COALESCE(?, purchase_price),
          useful_life_years = COALESCE(?, useful_life_years),
          current_value = ?,
          responsible_user_id = COALESCE(?, responsible_user_id),
          location_id = COALESCE(?, location_id),
          department_id = COALESCE(?, department_id),
          status = COALESCE(?, status)
      WHERE id = ?
    `, [name, description, purchase_date, purchase_price, useful_life_years, current_value, 
        responsible_user_id, location_id, department_id, status, id]);
    
    // บันทึก Log การแก้ไข
    const changes = {};
    let hasChanges = false;
    
    if (name && name !== existing.name) {
      changes.name = { old: existing.name, new: name };
      hasChanges = true;
    }
    if (purchase_price && purchase_price !== existing.purchase_price) {
      changes.purchase_price = { old: existing.purchase_price, new: purchase_price };
      hasChanges = true;
    }
    if (status && status !== existing.status) {
      changes.status = { old: existing.status, new: status };
      hasChanges = true;
    }
    
    if (hasChanges) {
      await this.logEquipmentHistory(id, 'updated', changes, data.updated_by || 1);
    }
    
    // ถ้ามีการเปลี่ยนแผนก ให้จัดการการตรวจนับทั้งสองแผนก
    if (department_id && department_id !== existing.department_id) {
      const currentYear = new Date().getFullYear();
      
      // 1. ลบครุภัณฑ์ออกจาก inspection_items ของแผนกเดิม
      const [inspections] = await db.query(`
        SELECT ai.id as inspection_id
        FROM annual_inspections ai
        WHERE ai.department_id = ? AND ai.inspection_year = ?
      `, [existing.department_id, currentYear]);
      
      if (inspections.length > 0) {
        for (const insp of inspections) {
          await db.query(`
            DELETE FROM inspection_items 
            WHERE inspection_id = ? AND equipment_id = ?
          `, [insp.inspection_id, id]);
        }
        
        // เปลี่ยนสถานะกลับเป็น in_progress เฉพาะถ้ามี unchecked items
        await db.query(`
          UPDATE annual_inspections ai
          SET status = 'in_progress' 
          WHERE ai.department_id = ? 
          AND ai.inspection_year = ?
          AND ai.status = 'completed'
          AND EXISTS (
            SELECT 1 FROM inspection_items ii
            JOIN equipment e ON ii.equipment_id = e.id
            WHERE ii.inspection_id = ai.id 
            AND e.department_id = ai.department_id
            AND ii.check_status IS NULL
          )
        `, [existing.department_id, currentYear]);
      }
      
      // 2. เพิ่มครุภัณฑ์เข้า inspection_items ของแผนกใหม่
      const [newInspections] = await db.query(`
        SELECT ai.id as inspection_id
        FROM annual_inspections ai
        WHERE ai.department_id = ? AND ai.inspection_year = ?
      `, [department_id, currentYear]);
      
      if (newInspections.length > 0) {
        for (const insp of newInspections) {
          await db.query(`
            INSERT IGNORE INTO inspection_items (inspection_id, equipment_id)
            VALUES (?, ?)
          `, [insp.inspection_id, id]);
        }
        
        // เปลี่ยนสถานะกลับเป็น in_progress เนื่องจากมีครุภัณฑ์ใหม่ที่ยังไม่ได้ตรวจ
        await db.query(`
          UPDATE annual_inspections 
          SET status = 'in_progress' 
          WHERE department_id = ? 
          AND inspection_year = ?
          AND status = 'completed'
        `, [department_id, currentYear]);
      }
    }
    
    return await this.getEquipmentById(id);
  }

  /**
   * ลบครุภัณฑ์
   */
  async deleteEquipment(id) {
    await db.query('DELETE FROM equipment WHERE id = ?', [id]);
    return { success: true, message: 'Equipment deleted successfully' };
  }

  /**
   * โอนย้ายผู้รับผิดชอบ
   */
  async transferResponsibility(equipmentId, toUserId, notes, createdBy) {
    const equipment = await this.getEquipmentById(equipmentId);
    if (!equipment) {
      throw new Error('Equipment not found');
    }
    
    const fromUserId = equipment.responsible_user_id;
    
    await db.query('UPDATE equipment SET responsible_user_id = ? WHERE id = ?', [toUserId, equipmentId]);
    
    await this.logEquipmentHistory(equipmentId, 'transfer_user', {
      from_user_id: fromUserId,
      to_user_id: toUserId,
      notes
    }, createdBy);
    
    return await this.getEquipmentById(equipmentId);
  }

  /**
   * โอนย้ายสถานที่
   */
  async transferLocation(equipmentId, toLocationId, notes, createdBy) {
    const equipment = await this.getEquipmentById(equipmentId);
    if (!equipment) {
      throw new Error('Equipment not found');
    }
    
    const fromLocationId = equipment.location_id;
    
    await db.query('UPDATE equipment SET location_id = ? WHERE id = ?', [toLocationId, equipmentId]);
    
    await this.logEquipmentHistory(equipmentId, 'transfer_location', {
      from_location_id: fromLocationId,
      to_location_id: toLocationId,
      notes
    }, createdBy);
    
    return await this.getEquipmentById(equipmentId);
  }

  /**
   * บันทึกประวัติการเปลี่ยนแปลง
   */
  async logEquipmentHistory(equipmentId, actionType, data, createdBy) {
    const { from_user_id, to_user_id, from_location_id, to_location_id, old_status, new_status, notes } = data;
    
    await db.query(`
      INSERT INTO equipment_history 
      (equipment_id, action_type, from_user_id, to_user_id, from_location_id, to_location_id, 
       old_status, new_status, notes, created_by)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [equipmentId, actionType, from_user_id, to_user_id, from_location_id, to_location_id, 
        old_status, new_status, notes, createdBy]);
  }

  /**
   * ดึงประวัติการเปลี่ยนแปลง
   */
  async getEquipmentHistory(equipmentId) {
    const [rows] = await db.query(`
      SELECT eh.*,
             fu.name as from_user_name,
             tu.name as to_user_name,
             fl.room_name as from_location_name,
             tl.room_name as to_location_name,
             cu.name as created_by_name
      FROM equipment_history eh
      LEFT JOIN users fu ON eh.from_user_id = fu.id
      LEFT JOIN users tu ON eh.to_user_id = tu.id
      LEFT JOIN locations fl ON eh.from_location_id = fl.id
      LEFT JOIN locations tl ON eh.to_location_id = tl.id
      LEFT JOIN users cu ON eh.created_by = cu.id
      WHERE eh.equipment_id = ?
      ORDER BY eh.created_at DESC
    `, [equipmentId]);
    
    return rows;
  }

  /**
   * อัพเดทมูลค่าปัจจุบันทั้งหมด (Batch Update)
   */
  async updateAllCurrentValues() {
    const [equipment] = await db.query('SELECT id, purchase_price, useful_life_years, purchase_date FROM equipment');
    
    for (const item of equipment) {
      const current_value = depreciationService.calculateCurrentValue(
        item.purchase_price,
        item.useful_life_years,
        item.purchase_date
      );
      
      await db.query('UPDATE equipment SET current_value = ? WHERE id = ?', [current_value, item.id]);
    }
    
    return { success: true, updated: equipment.length };
  }
}

module.exports = new EquipmentService();
