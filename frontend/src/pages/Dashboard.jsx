import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Grid,
  Typography,
  Box,
  Alert,
  CircularProgress,
  Chip
} from '@mui/material';
import InventoryIcon from '@mui/icons-material/Inventory';
import WarningIcon from '@mui/icons-material/Warning';
import TrendingDownIcon from '@mui/icons-material/TrendingDown';
import AssignmentIcon from '@mui/icons-material/Assignment';
import DownloadIcon from '@mui/icons-material/Download';
import PictureAsPdfIcon from '@mui/icons-material/PictureAsPdf';
import { Card, Button, Select } from '../shared';
import { dashboardAPI, aiAPI } from '../services/api';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import { saveAs } from 'file-saver';
import { loadThaiFont } from '../utils/thaiFont';

const Dashboard = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [statistics, setStatistics] = useState(null);
  const [recommendations, setRecommendations] = useState([]);
  const [aiInsights, setAiInsights] = useState(null);
  const [aiError, setAiError] = useState(null);
  const [departments, setDepartments] = useState([]);
  const [selectedDepartment, setSelectedDepartment] = useState('');

  useEffect(() => {
    fetchDepartments();
    fetchData();
    runAIAnalysis(); // เรียก AI analysis อัตโนมัติทุกครั้งที่โหลดหน้า
  }, [selectedDepartment]);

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

  const fetchData = async () => {
    try {
      setLoading(true);
      const params = selectedDepartment ? { department_id: selectedDepartment } : {};
      
      // ดึงสถิติ
      const statsRes = await dashboardAPI.getStatistics(params);
      setStatistics(statsRes.data.data);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const runAIAnalysis = async () => {
    try {
      const params = selectedDepartment ? { department_id: selectedDepartment } : {};
      
      const response = await aiAPI.analyze(params);
      
      if (response.data.success) {
        const analysisData = response.data.data;
        
        // โหลดคำแนะนำจาก database
        const recRes = await aiAPI.getRecommendations({ 
          ...params, 
          year: new Date().getFullYear() + 1 
        });
        
        // แปลงข้อมูลให้เป็นตัวเลข
        const normalizedData = (recRes.data.data || []).map(rec => ({
          ...rec,
          estimated_replacement_cost: parseFloat(rec.estimated_replacement_cost) || 0,
          years_used: parseFloat(rec.years_used) || 0,
          remaining_years: parseFloat(rec.remaining_years) || 0,
          depreciation_percentage: parseFloat(rec.depreciation_percentage) || 0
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
              // แปลง error message เป็นภาษาไทยที่เข้าใจง่าย
              const errorMsg = aiAnalysis.ai_error;
              if (errorMsg.includes('AI_QUOTA_EXCEEDED') || errorMsg.includes('quota') || errorMsg.includes('RESOURCE_EXHAUSTED')) {
                setAiError('โควต้า API หมดแล้ว กรุณาตรวจสอบแผนและการเรียกเก็บเงินของคุณ หรือรอสักครู่แล้วลองใหม่อีกครั้ง');
              } else if (errorMsg.includes('AI_OVERLOADED') || errorMsg.includes('UNAVAILABLE')) {
                setAiError('โมเดล AI กำลังโหลดหนัก กรุณาลองใหม่อีกครั้งในภายหลัง');
              } else {
                setAiError('เกิดข้อผิดพลาดในการเรียกใช้ AI');
              }
            }
            
            setAiInsights(aiAnalysis?.ai_insights);
          } catch (e) {
            console.error('Error parsing ai_analysis:', e);
          }
        }
      }
    } catch (error) {
      console.error('Error running AI analysis:', error);
      setRecommendations([]);
      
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
        }
      }
    }
  };

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="80vh">
        <CircularProgress />
      </Box>
    );
  }

  const formatCurrency = (value) => {
    return new Intl.NumberFormat('th-TH', { 
      style: 'currency', 
      currency: 'THB' 
    }).format(value);
  };

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'high': return 'error';
      case 'medium': return 'warning';
      case 'low': return 'info';
      default: return 'default';
    }
  };

  const exportToPDF = () => {
    try {
      const doc = new jsPDF();
      
      doc.setFontSize(18);
      doc.text('Equipment Management Dashboard Report', 14, 20);
      
      doc.setFontSize(12);
      doc.text(`Report Date: ${new Date().toLocaleDateString('en-US')}`, 14, 30);
      doc.text(`Budget Year: ${new Date().getFullYear() + 1}`, 14, 36);
      
      // Statistics Summary
      doc.setFontSize(14);
      doc.text('Statistics Summary', 14, 46);
      doc.setFontSize(10);
      doc.text(`Total Equipment: ${statistics?.total_equipment || 0} items`, 14, 54);
      doc.text(`Expiring Soon (< 1 year): ${statistics?.expiring_soon_count || 0} items`, 14, 60);
      doc.text(`Fully Depreciated: ${statistics?.fully_depreciated_count || 0} items`, 14, 66);
      doc.text(`Active Inspections: ${statistics?.active_inspections || 0} times`, 14, 72);
      doc.text(`Total Purchase Value: ${(statistics?.total_purchase_value || 0).toLocaleString()} THB`, 14, 78);
      doc.text(`Total Current Value: ${(statistics?.total_current_value || 0).toLocaleString()} THB`, 14, 84);
      
      // AI Recommendations
      if (recommendations.length > 0) {
        doc.setFontSize(14);
        doc.text(`AI Budget Recommendations (${recommendations.length} items)`, 14, 96);
        
        const totalBudget = recommendations.reduce((sum, r) => sum + (r.estimated_replacement_cost || 0), 0);
        doc.setFontSize(10);
        doc.text(`Total Estimated Budget: ${totalBudget.toLocaleString()} THB`, 14, 102);
        
        const tableData = recommendations.map(rec => [
          rec.equipment_code || '',
          rec.equipment_name || '',
          rec.department_name || '',
          `${(rec.years_used || 0).toFixed(1)}y`,
          `${(rec.remaining_years || 0).toFixed(1)}y`,
          `${(rec.depreciation_percentage || 0).toFixed(1)}%`,
          `${(rec.estimated_replacement_cost || 0).toLocaleString()}`,
          rec.priority === 'high' ? 'High' : rec.priority === 'medium' ? 'Med' : 'Low'
        ]);
        
        autoTable(doc, {
          startY: 108,
          head: [['Code', 'Equipment Name', 'Dept', 'Used', 'Left', 'Dep%', 'Cost(THB)', 'Pri']],
          body: tableData,
          styles: { 
            fontSize: 8,
            cellPadding: 1.5
          },
          headStyles: { 
            fillColor: [41, 128, 185], 
            fontStyle: 'bold',
            fontSize: 9
          },
          columnStyles: {
            0: { cellWidth: 20 },
            1: { cellWidth: 42 },
            2: { cellWidth: 20 },
            3: { cellWidth: 15 },
            4: { cellWidth: 15 },
            5: { cellWidth: 15 },
            6: { cellWidth: 25 },
            7: { cellWidth: 12 }
          }
        });
      }
      
      doc.save(`dashboard-report-${new Date().toISOString().split('T')[0]}.pdf`);
      alert('ส่งออก PDF สำเร็จ!\n(หมายเหตุ: ใช้ Export Excel สำหรับรายงานภาษาไทย)');
    } catch (error) {
      console.error('Error exporting PDF:', error);
      alert('เกิดข้อผิดพลาดในการสร้าง PDF\nแนะนำให้ใช้ Export Excel แทน');
    }
  };

  const exportToExcel = () => {
    // สถิติรวม
    const statsData = [
      ['Dashboard Report - Equipment Management'],
      ['Date:', new Date().toLocaleDateString('th-TH')],
      ['Year:', new Date().getFullYear() + 1],
      [],
      ['Statistics Summary'],
      ['Total Equipment', statistics?.total_equipment || 0],
      ['Expiring Soon', statistics?.expiring_soon_count || 0],
      ['Fully Depreciated', statistics?.fully_depreciated_count || 0],
      ['Active Inspections', statistics?.active_inspections || 0],
      ['Total Purchase Value', statistics?.total_purchase_value || 0],
      ['Total Current Value', statistics?.total_current_value || 0],
      []
    ];
    
    // คำแนะนำจาก AI
    if (recommendations.length > 0) {
      statsData.push(['AI Recommendations']);
      statsData.push(['Code', 'Name', 'Department', 'Used (years)', 'Remaining (years)', 'Depreciation %', 'Estimated Cost', 'Priority', 'Recommendation']);
      
      recommendations.forEach(rec => {
        statsData.push([
          rec.equipment_code,
          rec.equipment_name,
          rec.department_name,
          rec.years_used.toFixed(1),
          rec.remaining_years.toFixed(1),
          rec.depreciation_percentage.toFixed(1),
          rec.estimated_replacement_cost,
          rec.priority === 'high' ? 'สูง' : rec.priority === 'medium' ? 'กลาง' : 'ต่ำ',
          rec.recommendation_text
        ]);
      });
    }
    
    const ws = XLSX.utils.aoa_to_sheet(statsData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Dashboard');
    
    const excelBuffer = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
    const blob = new Blob([excelBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    saveAs(blob, `dashboard-report-${new Date().toISOString().split('T')[0]}.xlsx`);
  };

  return (
    <Box>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
        <Typography variant="h4" gutterBottom>
          Dashboard
        </Typography>
        <Box display="flex" gap={2}>
          {/* <Button 
            onClick={exportToPDF} 
            variant="outlined" 
            startIcon={<PictureAsPdfIcon />}
            color="error"
          >
            Export PDF
          </Button> */}
          <Button 
            onClick={exportToExcel} 
            variant="outlined" 
            startIcon={<DownloadIcon />}
            color="success"
          >
            Export Excel
          </Button>
        </Box>
      </Box>

      {/* สถิติรวม */}
      <Grid container spacing={3} mb={4}>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <Box display="flex" alignItems="center" gap={2}>
              <InventoryIcon color="primary" sx={{ fontSize: 40 }} />
              <Box>
                <Typography variant="h4">{statistics?.total_equipment || 0}</Typography>
                <Typography color="text.secondary">ครุภัณฑ์ทั้งหมด</Typography>
              </Box>
            </Box>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <Box display="flex" alignItems="center" gap={2}>
              <WarningIcon color="warning" sx={{ fontSize: 40 }} />
              <Box>
                <Typography variant="h4">{statistics?.expiring_soon_count || 0}</Typography>
                <Typography color="text.secondary">ใกล้หมดอายุ</Typography>
              </Box>
            </Box>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <Box display="flex" alignItems="center" gap={2}>
              <TrendingDownIcon color="error" sx={{ fontSize: 40 }} />
              <Box>
                <Typography variant="h4">{statistics?.fully_depreciated_count || 0}</Typography>
                <Typography color="text.secondary">หมดอายุแล้ว</Typography>
              </Box>
            </Box>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <Box display="flex" alignItems="center" gap={2}>
              <AssignmentIcon color="info" sx={{ fontSize: 40 }} />
              <Box>
                <Typography variant="h4">{statistics?.active_inspections || 0}</Typography>
                <Typography color="text.secondary">การตรวจนับที่กำลังดำเนินการ</Typography>
              </Box>
            </Box>
          </Card>
        </Grid>
      </Grid>

      {/* มูลค่า */}
      <Grid container spacing={3} mb={4}>
        <Grid item xs={12} md={6}>
          <Card>
            <Typography variant="h6" gutterBottom>มูลค่าครุภัณฑ์</Typography>
            <Typography variant="h5" color="primary">
              {formatCurrency(statistics?.total_purchase_value || 0)}
            </Typography>
            <Typography color="text.secondary">มูลค่าซื้อทั้งหมด</Typography>
          </Card>
        </Grid>

        <Grid item xs={12} md={6}>
          <Card>
            <Typography variant="h6" gutterBottom>มูลค่าปัจจุบัน</Typography>
            <Typography variant="h5" color="secondary">
              {formatCurrency(statistics?.total_current_value || 0)}
            </Typography>
            <Typography color="text.secondary">หลังหักค่าเสื่อมราคา</Typography>
          </Card>
        </Grid>
      </Grid>

      {/* คำแนะนำจาก AI */}
      <Card sx={{ mb: 4 }}>
        <Typography variant="h5" gutterBottom>
          🤖 คำแนะนำงบประมาณปี {new Date().getFullYear() + 1} (จาก AI)
        </Typography>
        
        {/* แสดง AI Error ถ้ามี */}
        {aiError && (
          <Alert severity="error" sx={{ mb: 2 }}>
            <Typography variant="body2">
              ⚠️ {aiError}
            </Typography>
          </Alert>
        )}
        
        {aiInsights ? (
          <Alert severity="info">
            <Typography variant="body2" sx={{ whiteSpace: 'pre-line' }}>
              {aiInsights}
            </Typography>
          </Alert>
        ) : recommendations.length === 0 ? (
          <Alert severity="success">
            🎉 ไม่พบครุภัณฑ์ที่ต้องเปลี่ยนในปีหน้า - ครุภัณฑ์ทั้งหมดยังใช้งานได้ดี
          </Alert>
        ) : (
          <Box mt={2}>
            <Button 
              variant="outlined" 
              onClick={() => navigate('/budget')}
              fullWidth
            >
              ดูรายละเอียดทั้งหมด
            </Button>
          </Box>
        )}
      </Card>

      {/* ครุภัณฑ์ที่ใกล้หมดอายุ */}
      {statistics?.expiring_equipment?.length > 0 && (
        <Card>
          <Typography variant="h6" gutterBottom>
            ⚠️ ครุภัณฑ์ที่ใกล้หมดอายุ (เหลือน้อยกว่า 1 ปี)
          </Typography>
          <Box sx={{ maxHeight: 300, overflow: 'auto' }}>
            {statistics.expiring_equipment.map((item, index) => (
              <Box
                key={index}
                sx={{
                  p: 2,
                  mb: 1,
                  border: '1px solid',
                  borderColor: 'divider',
                  borderRadius: 1,
                  cursor: 'pointer',
                  '&:hover': { bgcolor: 'action.hover' }
                }}
                onClick={() => navigate(`/equipment/${item.id}`)}
              >
                <Typography variant="subtitle2">{item.name}</Typography>
                <Typography variant="caption" color="text.secondary">
                  {item.equipment_code} | {item.department_name}
                </Typography>
              </Box>
            ))}
          </Box>
        </Card>
      )}
    </Box>
  );
};

export default Dashboard;
