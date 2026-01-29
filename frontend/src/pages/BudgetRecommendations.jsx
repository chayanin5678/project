import React, { useEffect, useState } from 'react';
import {
  Box,
  Typography,
  CircularProgress,
  Chip,
  Grid,
  Alert
} from '@mui/material';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import { Button, Card, Select, DataTable } from '../shared';
import { aiAPI, dashboardAPI } from '../services/api';

const BudgetRecommendations = () => {
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const [recommendations, setRecommendations] = useState([]);
  const [aiInsights, setAiInsights] = useState(null);
  const [aiError, setAiError] = useState(null);
  const [departments, setDepartments] = useState([]);
  const [selectedDepartment, setSelectedDepartment] = useState('');
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear() + 1);

  useEffect(() => {
    fetchDepartments();
  }, []);

  useEffect(() => {
    fetchRecommendations();
  }, [selectedDepartment, selectedYear]);

  const fetchDepartments = async () => {
    try {
      const response = await dashboardAPI.getDepartments();
      setDepartments([
        { value: '', label: 'ทั้งหมด' },
        ...response.data.data.map(d => ({ value: d.id, label: d.name }))
      ]);
    } catch (error) {
      console.error('Error fetching departments:', error);
    }
  };

  const fetchRecommendations = async () => {
    try {
      setLoading(true);
      const params = {
        year: selectedYear,
        ...(selectedDepartment && { department_id: selectedDepartment })
      };
      
      const response = await aiAPI.getRecommendations(params);
      
      // แปลงข้อมูลให้เป็นตัวเลข
      const normalizedData = (response.data.data || []).map(rec => ({
        ...rec,
        estimated_replacement_cost: parseFloat(rec.estimated_replacement_cost) || 0,
        years_used: parseFloat(rec.years_used) || 0,
        remaining_years: parseFloat(rec.remaining_years) || 0,
        depreciation_percentage: parseFloat(rec.depreciation_percentage) || 0,
        current_value: parseFloat(rec.current_value) || 0
      }));
      
      setRecommendations(normalizedData);
      
      // ดึง AI insights หรือ AI error จากรายการแรก (ถ้ามี)
      if (normalizedData.length > 0 && normalizedData[0].ai_analysis) {
        try {
          const aiAnalysis = typeof normalizedData[0].ai_analysis === 'string' 
            ? JSON.parse(normalizedData[0].ai_analysis) 
            : normalizedData[0].ai_analysis;
          
          // แสดง AI error ถ้ามี
          if (aiAnalysis?.ai_error) {
            const errorMsg = aiAnalysis.ai_error;
            if (errorMsg.includes('AI_QUOTA_EXCEEDED') || errorMsg.includes('quota') || errorMsg.includes('RESOURCE_EXHAUSTED')) {
              setAiError('โควต้า API หมดแล้ว กรุณาตรวจสอบแผนและการเรียกเก็บเงินของคุณ หรือรอสักครู่แล้วลองใหม่อีกครั้ง');
            } else if (errorMsg.includes('AI_OVERLOADED') || errorMsg.includes('UNAVAILABLE')) {
              setAiError('โมเดล AI กำลังโหลดหนัก กรุณาลองใหม่อีกครั้งในภายหลัง');
            } else {
              setAiError('เกิดข้อผิดพลาดในการเรียกใช้ AI');
            }
          } else {
            setAiError(null); // ล้าง error เก่าถ้าไม่มี error ใหม่
          }
          
          setAiInsights(aiAnalysis?.ai_insights);
        } catch (e) {
          console.error('Error parsing ai_analysis:', e);
        }
      } else {
        setAiInsights(null);
        setAiError(null);
      }
    } catch (error) {
      console.error('Error fetching recommendations:', error);
    } finally {
      setLoading(false);
    }
  };

  const runAnalysis = async () => {
    try {
      setAnalyzing(true);
      const params = selectedDepartment ? { department_id: selectedDepartment } : {};
      
      const response = await aiAPI.analyze(params);
      
      // โหลดข้อมูลจากฐานข้อมูลใหม่หลังจากวิเคราะห์เสร็จ
      await fetchRecommendations();
      
      // แสดงจำนวนจริงจาก state หลัง fetch
      setTimeout(() => {
        alert(`วิเคราะห์ข้อมูลเรียบร้อยแล้ว\nพบครุภัณฑ์ที่ควรเปลี่ยน ${response.data.data.equipment_need_replacement || 0} รายการ\nบันทึกแล้ว ${response.data.data.saved || 0} รายการ`);
      }, 100);
    } catch (error) {
      console.error('Error analyzing:', error);
      
      // แสดง error message จาก backend
      const backendMessage = error.response?.data?.message;
      if (backendMessage) {
        setAiError(backendMessage);
      } else {
        // fallback สำหรับ error อื่นๆ
        const errorMsg = error.message || '';
        if (errorMsg.includes('quota') || errorMsg.includes('RESOURCE_EXHAUSTED')) {
          setAiError('โควต้า AI API หมดแล้ว กรุณาตรวจสอบแผนและการเรียกเก็บเงินของคุณ');
        } else if (errorMsg.includes('UNAVAILABLE')) {
          setAiError('โมเดล AI กำลังโหลดหนัก กรุณาลองใหม่อีกครั้งในภายหลัง');
        } else {
          setAiError('เกิดข้อผิดพลาดในการวิเคราะห์ข้อมูล กรุณาลองใหม่อีกครั้ง');
        }
      }
    } finally {
      setAnalyzing(false);
    }
  };

  const formatCurrency = (value) => {
    return new Intl.NumberFormat('th-TH', { 
      style: 'currency', 
      currency: 'THB',
      maximumFractionDigits: 0
    }).format(value);
  };

  const getPriorityLabel = (priority) => {
    const labels = {
      high: 'เร่งด่วน',
      medium: 'ปานกลาง',
      low: 'ต่ำ'
    };
    return labels[priority] || priority;
  };

  const getPriorityColor = (priority) => {
    const colors = {
      high: 'error',
      medium: 'warning',
      low: 'info'
    };
    return colors[priority] || 'default';
  };

  const columns = [
    { 
      id: 'priority', 
      label: 'ระดับความสำคัญ', 
      minWidth: 120,
      align: 'center',
      render: (row) => (
        <Chip 
          label={getPriorityLabel(row.priority)} 
          color={getPriorityColor(row.priority)} 
          size="small" 
        />
      )
    },
    { 
      id: 'equipment_code', 
      label: 'รหัสครุภัณฑ์', 
      minWidth: 120 
    },
    { 
      id: 'equipment_name', 
      label: 'ชื่อครุภัณฑ์', 
      minWidth: 200 
    },
    { 
      id: 'department_name', 
      label: 'แผนก', 
      minWidth: 120 
    },
    { 
      id: 'years_used', 
      label: 'ใช้มาแล้ว (ปี)', 
      minWidth: 100,
      align: 'center',
      render: (row) => parseFloat(row.years_used).toFixed(1)
    },
    { 
      id: 'remaining_years', 
      label: 'เหลืออายุ (ปี)', 
      minWidth: 100,
      align: 'center',
      render: (row) => parseFloat(row.remaining_years).toFixed(1)
    },
    { 
      id: 'depreciation_percentage', 
      label: 'ค่าเสื่อม', 
      minWidth: 100,
      align: 'center',
      render: (row) => `${parseFloat(row.depreciation_percentage).toFixed(1)}%`
    },
    { 
      id: 'current_value', 
      label: 'มูลค่าปัจจุบัน', 
      minWidth: 120,
      align: 'right',
      render: (row) => formatCurrency(row.current_value)
    },
    { 
      id: 'estimated_replacement_cost', 
      label: 'ราคาประเมิน', 
      minWidth: 120,
      align: 'right',
      render: (row) => (
        <Typography fontWeight="bold" color="primary.main">
          {formatCurrency(row.estimated_replacement_cost)}
        </Typography>
      )
    },
    { 
      id: 'recommendation_text', 
      label: 'คำแนะนำ', 
      minWidth: 300,
      render: (row) => (
        <Typography variant="body2">{row.recommendation_text}</Typography>
      )
    },
  ];

  const yearOptions = [
    { value: new Date().getFullYear(), label: `${new Date().getFullYear()}` },
    { value: new Date().getFullYear() + 1, label: `${new Date().getFullYear() + 1}` },
    { value: new Date().getFullYear() + 2, label: `${new Date().getFullYear() + 2}` },
  ];

  const totalBudget = recommendations.reduce((sum, item) => sum + (item.estimated_replacement_cost || 0), 0);
  const highPriority = recommendations.filter(r => r.priority === 'high').length;
  const mediumPriority = recommendations.filter(r => r.priority === 'medium').length;
  const lowPriority = recommendations.filter(r => r.priority === 'low').length;

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="80vh">
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
        <Typography variant="h4">
          คำแนะนำงบประมาณ (AI Analysis)
        </Typography>
        <Box display="flex" gap={2}>
          <Select
            value={selectedYear}
            onChange={(e) => setSelectedYear(e.target.value)}
            options={yearOptions}
            sx={{ minWidth: 150 }}
            size="small"
          />
          <Select
            value={selectedDepartment}
            onChange={(e) => setSelectedDepartment(e.target.value)}
            options={departments}
            sx={{ minWidth: 200 }}
            size="small"
          />
          <Button 
            variant="contained" 
            startIcon={<TrendingUpIcon />}
            onClick={runAnalysis}
            disabled={analyzing}
          >
            {analyzing ? 'กำลังวิเคราะห์...' : 'วิเคราะห์ใหม่'}
          </Button>
        </Box>
      </Box>

      {/* แสดง AI Error ถ้ามี */}
      {aiError && (
        <Alert severity="error" sx={{ mb: 3 }}>
          <Typography variant="body1">
            ⚠️ {aiError}
          </Typography>
        </Alert>
      )}

      {recommendations.length === 0 ? (
        <Alert severity="info">
          ยังไม่มีคำแนะนำสำหรับปี {selectedYear} กรุณากดปุ่ม "วิเคราะห์ใหม่" เพื่อให้ AI วิเคราะห์ข้อมูล
        </Alert>
      ) : (
        <>
          {/* AI Insights */}
          {aiInsights ? (
            <Card>
              <Alert severity="info">
                <Typography variant="h6" gutterBottom>
                  💡 คำแนะนำจาก AI
                </Typography>
                <Typography variant="body2" sx={{ whiteSpace: 'pre-line' }}>
                  {aiInsights}
                </Typography>
              </Alert>
            </Card>
          ) : (
            <Alert severity="warning">
              กรุณากดปุ่ม "วิเคราะห์ใหม่" เพื่อรับคำแนะนำจาก AI
            </Alert>
          )}
        </>
      )}
    </Box>
  );
};

export default BudgetRecommendations;
