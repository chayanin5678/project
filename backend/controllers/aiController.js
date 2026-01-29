/**
 * AI Controller
 * จัดการคำขอ AI Analysis และคำแนะนำงบประมาณ
 */

const aiService = require('../services/aiService');

class AIController {
  async analyzeBudget(req, res) {
    try {
      const departmentId = req.query.department_id || req.body.department_id || null;
      
      console.log('Starting AI analysis for department:', departmentId);
      
      const analysis = await aiService.analyzeBudgetRecommendations(departmentId);
      
      console.log('Analysis complete, saving recommendations...');
      
      // บันทึกคำแนะนำลงฐานข้อมูล
      const saveResult = await aiService.saveBudgetRecommendations(analysis);
      
      console.log('Save result:', saveResult);
      
      res.json({ 
        success: true, 
        data: {
          ...analysis,
          saved: saveResult.saved,
          message: `วิเคราะห์และบันทึก ${saveResult.saved} รายการเรียบร้อยแล้ว`
        }
      });
    } catch (error) {
      console.error('Error in analyzeBudget:', error);
      
      // ตรวจสอบว่าเป็น AI quota/overload error หรือไม่
      const errorMessage = error.message || '';
      let statusCode = 500;
      let userMessage = error.message;
      
      if (errorMessage.includes('AI_QUOTA_EXCEEDED')) {
        statusCode = 429;
        userMessage = 'โควต้า API หมดแล้ว กรุณาตรวจสอบแผนและการเรียกเก็บเงินของคุณ หรือรอสักครู่แล้วลองใหม่อีกครั้ง';
      } else if (errorMessage.includes('AI_OVERLOADED')) {
        statusCode = 503;
        userMessage = 'โมเดล AI กำลังโหลดหนัก กรุณาลองใหม่อีกครั้งในภายหลัง';
      }
      
      res.status(statusCode).json({ 
        success: false, 
        message: userMessage,
        error: error.message,
        details: process.env.NODE_ENV === 'development' ? error.stack : undefined
      });
    }
  }

  async getRecommendations(req, res) {
    try {
      const year = req.query.year || new Date().getFullYear() + 1;
      const departmentId = req.query.department_id || null;
      
      const recommendations = await aiService.getSavedRecommendations(year, departmentId);
      
      res.json({ success: true, data: recommendations });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  }
}

module.exports = new AIController();
