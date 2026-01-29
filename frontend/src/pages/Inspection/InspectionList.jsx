import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Typography,
  CircularProgress,
  Chip
} from '@mui/material';
import { DataTable, Button } from '../../shared';
import { inspectionAPI, dashboardAPI } from '../../services/api';

const InspectionList = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [inspections, setInspections] = useState([]);

  useEffect(() => {
    fetchInspections();
    autoCreateInspectionForCurrentYear();
  }, []);

  const autoCreateInspectionForCurrentYear = async () => {
    try {
      const currentYear = new Date().getFullYear();
      
      // ตรวจสอบว่ามีการตรวจนับของปีนี้แล้วหรือไม่
      const response = await inspectionAPI.getAll();
      const inspections = response.data.data;
      const hasCurrentYear = inspections.some(i => i.inspection_year === currentYear);
      
      if (!hasCurrentYear) {
        // ดึงรายการแผนก
        const deptResponse = await dashboardAPI.getDepartments();
        const depts = deptResponse.data.data;
        
        if (depts.length > 0) {
          // สร้างการตรวจนับสำหรับทุกแผนก
          const createPromises = depts.map(dept => 
            inspectionAPI.create({
              year: currentYear,
              department_id: dept.id,
              start_date: `${currentYear}-01-01`,
              end_date: `${currentYear}-12-31`
            })
          );
          
          await Promise.all(createPromises);
          console.log(`Auto-created inspections for ${depts.length} departments in year ${currentYear}`);
          
          // Refresh data
          fetchInspections();
        }
      }
    } catch (error) {
      console.error('Error auto-creating inspections:', error);
    }
  };

  const fetchInspections = async () => {
    try {
      setLoading(true);
      const response = await inspectionAPI.getAll();
      setInspections(response.data.data);
    } catch (error) {
      console.error('Error fetching inspections:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusLabel = (status) => {
    const labels = {
      planning: 'วางแผน',
      in_progress: 'กำลังดำเนินการ',
      completed: 'เสร็จสิ้น'
    };
    return labels[status] || status;
  };

  const getStatusColor = (status) => {
    const colors = {
      planning: 'default',
      in_progress: 'warning',
      completed: 'success'
    };
    return colors[status] || 'default';
  };

  const columns = [
    { 
      id: 'inspection_year', 
      label: 'ปี', 
      minWidth: 80 
    },
    { 
      id: 'department_name', 
      label: 'แผนก', 
      minWidth: 150 
    },
    { 
      id: 'total_items', 
      label: 'จำนวนครุภัณฑ์', 
      minWidth: 120,
      align: 'center'
    },
    { 
      id: 'checked_count', 
      label: 'ตรวจแล้ว', 
      minWidth: 100,
      align: 'center',
      render: (row) => (
        <Typography>
          {row.checked_count || 0} / {row.total_items}
        </Typography>
      )
    },
    { 
      id: 'progress', 
      label: 'ความคืบหน้า', 
      minWidth: 120,
      align: 'center',
      render: (row) => {
        const percent = row.total_items > 0 
          ? ((row.checked_count || 0) / row.total_items * 100).toFixed(0)
          : 0;
        return <Typography>{percent}%</Typography>;
      }
    },
    { 
      id: 'status', 
      label: 'สถานะ', 
      minWidth: 120,
      align: 'center',
      render: (row) => (
        <Chip 
          label={getStatusLabel(row.status)} 
          color={getStatusColor(row.status)} 
          size="small" 
        />
      )
    },
    { 
      id: 'actions', 
      label: 'จัดการ', 
      minWidth: 100,
      align: 'center',
      render: (row) => (
        <Button 
          size="small" 
          variant="outlined"
          onClick={() => navigate(`/inspection/${row.id}`)}
        >
          ดูรายละเอียด
        </Button>
      )
    },
  ];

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
          การตรวจนับครุภัณฑ์ประจำปี
        </Typography>
      </Box>

      <DataTable
        columns={columns}
        data={inspections}
      />
    </Box>
  );
};

export default InspectionList;
