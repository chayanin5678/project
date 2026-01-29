

const axios = require('axios');
const depreciationService = require('./depreciationService');
const db = require('../config/database');

class AIService {
  
   // วิเคราะห์ครุภัณฑ์และแนะนำงบประมาณปีหน้า
   
  async analyzeBudgetRecommendations(departmentId = null) {
    // ดึงข้อมูลครุภัณฑ์ทั้งหมดที่ใช้งานอยู่
    let query = `
      SELECT e.*, d.name as department_name
      FROM equipment e
      LEFT JOIN departments d ON e.department_id = d.id
      WHERE e.status != 'disposed'
    `;
    
    const params = [];
    if (departmentId) {
      query += ' AND e.department_id = ?';
      params.push(departmentId);
    }
    
    const [equipment] = await db.query(query, params);
    
    // คำนวณค่าเสื่อมและหาครุภัณฑ์ที่ควรเปลี่ยน
    const analysis = equipment.map(item => {
      const depreciation = depreciationService.calculateFullDepreciation(item);
      return {
        id: item.id,
        equipment_code: item.equipment_code,
        name: item.name,
        department_name: item.department_name,
        purchase_date: item.purchase_date,
        purchase_price: item.purchase_price,
        current_value: depreciation.currentValue,
        remaining_years: depreciation.remainingYears,
        depreciation_percentage: depreciation.depreciationPercentage,
        is_fully_depreciated: depreciation.isFullyDepreciated,
        years_used: depreciation.yearsUsed
      };
    });
    
    // กรองครุภัณฑ์ที่ควรเปลี่ยน
    const needReplacement = analysis.filter(item => {
      const shouldReplace = item.is_fully_depreciated || item.remaining_years < 1 || item.depreciation_percentage > 90;
      console.log(`${item.equipment_code}: depreciation=${item.depreciation_percentage.toFixed(1)}%, remaining=${item.remaining_years.toFixed(1)}y, fully_depreciated=${item.is_fully_depreciated}, shouldReplace=${shouldReplace}`);
      return shouldReplace;
    });
    
    console.log(`Total equipment: ${analysis.length}, Need replacement: ${needReplacement.length}`);
    
    // เรียกใช้ AI API เสมอ (วิเคราะห์ทุกครุภัณฑ์)
    let aiRecommendations = null;
    let aiError = null;
    if (process.env.AI_API_KEY && process.env.AI_API_KEY !== 'your_ai_api_key_here') {
      try {
        // ส่งข้อมูลทั้งหมดให้ AI วิเคราะห์
        aiRecommendations = await this.callAIAPI(analysis);
      } catch (error) {
        console.error('AI API Error:', error.message);
        aiError = error.message; // เก็บ error message ไว้
      }
    }
    
    // สร้างคำแนะนำ
    const recommendations = needReplacement.map(item => {
      let priority = 'low';
      let recommendationText = '';
      
      if (item.is_fully_depreciated) {
        priority = 'high';
        recommendationText = `ครุภัณฑ์หมดอายุการใช้งานแล้ว ควรจัดซื้อใหม่ทันที`;
      } else if (item.remaining_years < 0.5) {
        priority = 'high';
        recommendationText = `เหลืออายุการใช้งานน้อยกว่า 6 เดือน ควรวางแผนจัดซื้อใหม่`;
      } else if (item.remaining_years < 1) {
        priority = 'medium';
        recommendationText = `เหลืออายุการใช้งานประมาณ ${Math.ceil(item.remaining_years * 12)} เดือน ควรเตรียมงบประมาณปีหน้า`;
      } else if (item.depreciation_percentage > 90) {
        priority = 'medium';
        recommendationText = `ค่าเสื่อมราคามากกว่า 90% แล้ว พิจารณาเปลี่ยนใหม่`;
      }
      
      return {
        equipment_id: item.id,
        equipment_code: item.equipment_code,
        equipment_name: item.name,
        department_name: item.department_name,
        current_value: item.current_value,
        estimated_replacement_cost: item.purchase_price * 1.1, // เพิ่ม 10% สำหรับเงินเฟ้อ
        priority,
        recommendation_text: recommendationText,
        years_used: item.years_used.toFixed(2),
        remaining_years: item.remaining_years.toFixed(2),
        depreciation_percentage: item.depreciation_percentage.toFixed(2)
      };
    });
    
    // จัดเรียงตาม priority
    const priorityOrder = { high: 1, medium: 2, low: 3 };
    recommendations.sort((a, b) => priorityOrder[a.priority] - priorityOrder[b.priority]);
    
    // สรุปงบประมาณที่แนะนำ
    const totalEstimatedBudget = recommendations.reduce((sum, item) => sum + item.estimated_replacement_cost, 0);
    
    return {
      year: new Date().getFullYear() + 1,
      analysis_date: new Date(),
      total_equipment_analyzed: analysis.length,
      equipment_need_replacement: needReplacement.length,
      total_estimated_budget: totalEstimatedBudget,
      recommendations,
      ai_insights: aiRecommendations,
      ai_error: aiError // เพิ่ม error message
    };
  }

  /**
   * เรียกใช้ AI API สำหรับการวิเคราะห์
   */
  async callAIAPI(equipmentData) {
    const prompt = `วิเคราะห์ข้อมูลครุภัณฑ์ทั้งหมด ${equipmentData.length} รายการต่อไปนี้:

${JSON.stringify(equipmentData.map(item => ({
  รหัส: item.equipment_code,
  ชื่อ: item.name,
  แผนก: item.department_name,
  ราคาซื้อ: item.purchase_price,
  มูลค่าปัจจุบัน: item.current_value.toFixed(2),
  ใช้มาแล้ว: item.years_used.toFixed(2) + ' ปี',
  เหลืออายุ: item.remaining_years.toFixed(2) + ' ปี',
  ค่าเสื่อม: item.depreciation_percentage.toFixed(1) + '%'
})), null, 2)}

กรุณาวิเคราะห์และให้คำแนะนำดังนี้:
1. ประเมินสภาพครุภัณฑ์แต่ละรายการ
2. ครุภัณฑ์ใดควรจัดซื้อใหม่ในปีหน้า (2027)
3. ควรจัดสรรงบประมาณอย่างไร
4. ข้อเสนอแนะเพิ่มเติมในการบริหารจัดการครุภัณฑ์

ตอบเป็นภาษาไทยแบบกระชับ ประมาณ 200-300 คำ`;

    try {
      const provider = process.env.AI_API_PROVIDER || 'openai';
      
      if (provider === 'gemini') {
        // Google Gemini API (using v1beta endpoint with gemini-2.0-flash-exp)
        const response = await axios.post(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-lite:generateContent`,
          {
            contents: [{
              parts: [{
                text: `คุณเป็นผู้เชี่ยวชาญด้านการบริหารจัดการครุภัณฑ์และงบประมาณ\n\n${prompt}`
              }]
            }],
            generationConfig: {
              temperature: 0.7,
              maxOutputTokens: 50000,
            }
          },
          {
            headers: {
              'Content-Type': 'application/json',
              'x-goog-api-key': process.env.AI_API_KEY
            }
          }
        );

        const text = response.data?.candidates?.[0]?.content?.parts?.[0]?.text;
        return text || null;
      } else {
        // OpenAI API (default)
        const response = await axios.post(
          process.env.AI_API_URL || 'https://api.openai.com/v1/chat/completions',
          {
            model: 'gpt-3.5-turbo',
            messages: [
              { role: 'system', content: 'คุณเป็นผู้เชี่ยวชาญด้านการบริหารจัดการครุภัณฑ์และงบประมาณ' },
              { role: 'user', content: prompt }
            ],
            max_tokens: 1000,
            temperature: 0.7
          },
          {
            headers: {
              'Authorization': `Bearer ${process.env.AI_API_KEY}`,
              'Content-Type': 'application/json'
            }
          }
        );

        return response.data.choices[0].message.content;
      }
    } catch (error) {
      console.error('AI API call failed:', error.response?.data || error.message);
      
      // จัดการ error แบบต่างๆ
      if (error.response?.data?.error) {
        const apiError = error.response.data.error;
        
        // Quota exceeded (429)
        if (apiError.code === 429 || apiError.status === 'RESOURCE_EXHAUSTED') {
          throw new Error('AI_QUOTA_EXCEEDED: โควต้า API หมดแล้ว กรุณาตรวจสอบแผนและการเรียกเก็บเงินของคุณ หรือรอสักครู่แล้วลองใหม่อีกครั้ง');
        }
        
        // Model overloaded (503)
        if (apiError.code === 503 || apiError.status === 'UNAVAILABLE') {
          throw new Error('AI_OVERLOADED: โมเดล AI กำลังโหลดหนัก กรุณาลองใหม่อีกครั้งในภายหลัง');
        }
      }
      
      throw error;
    }
  }

  /**
   * บันทึกคำแนะนำงบประมาณลงฐานข้อมูล
   */
  async saveBudgetRecommendations(analysisData) {
    try {
      const year = analysisData.year;
      const recommendations = analysisData.recommendations || [];
      
      // ลบข้อมูลเก่าของปีนี้ออกก่อน เพื่อให้มีเฉพาะผลวิเคราะห์ล่าสุด
      await db.query('DELETE FROM budget_recommendations WHERE year = ?', [year]);
      
      if (recommendations.length === 0) {
        return { success: true, saved: 0, message: 'ไม่มีคำแนะนำที่ต้องบันทึก' };
      }
      
      let savedCount = 0;
      for (const rec of recommendations) {
        try {
          // เก็บ AI error ในฐานข้อมูลด้วย (ถ้ามี)
          const aiAnalysisData = {
            ai_insights: analysisData.ai_insights,
            ai_error: analysisData.ai_error,
            recommendation: rec
          };
          
          await db.query(`
            INSERT INTO budget_recommendations 
            (year, equipment_id, recommendation_text, priority, estimated_cost, ai_analysis, created_at)
            VALUES (?, ?, ?, ?, ?, ?, NOW())
          `, [
            year,
            rec.equipment_id,
            rec.recommendation_text,
            rec.priority,
            rec.estimated_replacement_cost,
            JSON.stringify(aiAnalysisData)
          ]);
          savedCount++;
        } catch (itemError) {
          console.error(`Error saving recommendation for equipment ${rec.equipment_id}:`, itemError.message);
        }
      }
      
      return { success: true, saved: savedCount, total: recommendations.length };
    } catch (error) {
      console.error('Error in saveBudgetRecommendations:', error);
      throw error;
    }
  }

  /**
   * ดึงคำแนะนำงบประมาณที่บันทึกไว้
   */
  async getSavedRecommendations(year, departmentId = null) {
    try {
      let query = `
        SELECT 
          br.id,
          br.year,
          br.equipment_id,
          br.recommendation_text,
          br.priority,
          br.estimated_cost as estimated_replacement_cost,
          br.ai_analysis,
          br.created_at,
          br.updated_at,
          e.equipment_code,
          e.name as equipment_name,
          e.purchase_price,
          e.purchase_date,
          e.useful_life_years,
          e.current_value,
          d.name as department_name,
          TIMESTAMPDIFF(DAY, e.purchase_date, CURDATE()) / 365.25 as years_used,
          GREATEST(0, e.useful_life_years - (TIMESTAMPDIFF(DAY, e.purchase_date, CURDATE()) / 365.25)) as remaining_years,
          LEAST(100, (TIMESTAMPDIFF(DAY, e.purchase_date, CURDATE()) / 365.25 / e.useful_life_years * 100)) as depreciation_percentage
        FROM budget_recommendations br
        JOIN equipment e ON br.equipment_id = e.id
        LEFT JOIN departments d ON e.department_id = d.id
        WHERE br.year = ?
      `;
      
      const params = [year];
      if (departmentId) {
        query += ' AND e.department_id = ?';
        params.push(departmentId);
      }
      
      query += ' ORDER BY FIELD(br.priority, "high", "medium", "low"), br.created_at DESC';
      
      const [rows] = await db.query(query, params);
      
      // ถ้าไม่มีข้อมูล ให้ return array ว่าง
      return rows || [];
    } catch (error) {
      console.error('Error in getSavedRecommendations:', error);
      return [];
    }
  }
}

module.exports = new AIService();
