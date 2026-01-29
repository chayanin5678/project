import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Typography,
  CircularProgress,
  Chip,
  IconButton,
  Tooltip
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import VisibilityIcon from '@mui/icons-material/Visibility';
import { Button, DataTable, Select } from '../../shared';
import { equipmentAPI, dashboardAPI } from '../../services/api';

const EquipmentList = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [equipment, setEquipment] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [selectedDepartment, setSelectedDepartment] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('');

  useEffect(() => {
    fetchDepartments();
  }, []);

  useEffect(() => {
    fetchEquipment();
  }, [selectedDepartment, selectedStatus]);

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

  const fetchEquipment = async () => {
    try {
      setLoading(true);
      const params = {};
      if (selectedDepartment) params.department_id = selectedDepartment;
      if (selectedStatus) params.status = selectedStatus;
      
      const response = await equipmentAPI.getAll(params);
      setEquipment(response.data.data);
    } catch (error) {
      console.error('Error fetching equipment:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('คุณต้องการลบครุภัณฑ์นี้หรือไม่?')) {
      try {
        await equipmentAPI.delete(id);
        fetchEquipment();
        alert('ลบครุภัณฑ์สำเร็จ');
      } catch (error) {
        console.error('Error deleting equipment:', error);
        alert('เกิดข้อผิดพลาดในการลบครุภัณฑ์');
      }
    }
  };

  const formatCurrency = (value) => {
    return new Intl.NumberFormat('th-TH', { 
      style: 'currency', 
      currency: 'THB',
      maximumFractionDigits: 0 
    }).format(value);
  };

  const getStatusLabel = (status) => {
    const labels = {
      active: 'ใช้งาน',
      inactive: 'ไม่ใช้งาน',
      damaged: 'ชำรุด',
      disposed: 'จำหน่าย'
    };
    return labels[status] || status;
  };

  const getStatusColor = (status) => {
    const colors = {
      active: 'success',
      inactive: 'default',
      damaged: 'warning',
      disposed: 'error'
    };
    return colors[status] || 'default';
  };

  const columns = [
    { 
      id: 'equipment_code', 
      label: 'รหัสครุภัณฑ์', 
      minWidth: 120 
    },
    { 
      id: 'name', 
      label: 'ชื่อครุภัณฑ์', 
      minWidth: 200 
    },
    { 
      id: 'department_name', 
      label: 'แผนก', 
      minWidth: 120 
    },
    { 
      id: 'responsible_user_name', 
      label: 'ผู้รับผิดชอบ', 
      minWidth: 150 
    },
    { 
      id: 'purchase_price', 
      label: 'ราคาซื้อ', 
      minWidth: 100,
      align: 'right',
      render: (row) => formatCurrency(row.purchase_price)
    },
    { 
      id: 'current_value', 
      label: 'มูลค่าปัจจุบัน', 
      minWidth: 120,
      align: 'right',
      render: (row) => formatCurrency(row.depreciation?.currentValue || 0)
    },
    { 
      id: 'depreciation', 
      label: 'ค่าเสื่อม', 
      minWidth: 100,
      align: 'center',
      render: (row) => (
        <Box>
          {row.depreciation?.depreciationPercentage.toFixed(1)}%
          {row.depreciation?.isFullyDepreciated && (
            <Chip label="หมดอายุ" size="small" color="error" sx={{ ml: 1 }} />
          )}
        </Box>
      )
    },
    { 
      id: 'status', 
      label: 'สถานะ', 
      minWidth: 100,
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
      minWidth: 150,
      align: 'center',
      render: (row) => (
        <Box>
          <Tooltip title="ดูรายละเอียด">
            <IconButton size="small" onClick={() => navigate(`/equipment/${row.id}`)}>
              <VisibilityIcon />
            </IconButton>
          </Tooltip>
          <Tooltip title="แก้ไข">
            <IconButton size="small" onClick={() => navigate(`/equipment/${row.id}/edit`)}>
              <EditIcon />
            </IconButton>
          </Tooltip>
          <Tooltip title="ลบ">
            <IconButton size="small" onClick={() => handleDelete(row.id)} color="error">
              <DeleteIcon />
            </IconButton>
          </Tooltip>
        </Box>
      )
    },
  ];

  const statusOptions = [
    { value: '', label: 'ทั้งหมด' },
    { value: 'active', label: 'ใช้งาน' },
    { value: 'inactive', label: 'ไม่ใช้งาน' },
    { value: 'damaged', label: 'ชำรุด' },
    { value: 'disposed', label: 'จำหน่าย' },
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
          จัดการครุภัณฑ์
        </Typography>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => navigate('/equipment/new')}
        >
          เพิ่มครุภัณฑ์
        </Button>
      </Box>

      <Box display="flex" gap={2} mb={3}>
        <Select
          label="แผนก"
          value={selectedDepartment}
          onChange={(e) => setSelectedDepartment(e.target.value)}
          options={departments}
          sx={{ minWidth: 200 }}
        />
        <Select
          label="สถานะ"
          value={selectedStatus}
          onChange={(e) => setSelectedStatus(e.target.value)}
          options={statusOptions}
          sx={{ minWidth: 200 }}
        />
      </Box>

      <DataTable
        columns={columns}
        data={equipment}
      />
    </Box>
  );
};

export default EquipmentList;
