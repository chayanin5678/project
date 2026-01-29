import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Box,
  Typography,
  Grid,
  CircularProgress
} from '@mui/material';
import { Button, TextField, Select, Card } from '../../shared';
import { equipmentAPI, dashboardAPI } from '../../services/api';

const EquipmentForm = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const isEdit = Boolean(id);

  const [loading, setLoading] = useState(false);
  const [departments, setDepartments] = useState([]);
  const [users, setUsers] = useState([]);
  const [locations, setLocations] = useState([]);
  
  const [formData, setFormData] = useState({
    equipment_code: '',
    name: '',
    description: '',
    purchase_date: '',
    purchase_price: '',
    useful_life_years: '5',
    responsible_user_id: '',
    location_id: '',
    department_id: '',
    status: 'active'
  });

  useEffect(() => {
    fetchMasterData();
    if (isEdit) {
      fetchEquipment();
    }
  }, [id]);

  const fetchMasterData = async () => {
    try {
      const [deptRes, userRes, locRes] = await Promise.all([
        dashboardAPI.getDepartments(),
        dashboardAPI.getUsers(),
        dashboardAPI.getLocations()
      ]);

      setDepartments(deptRes.data.data.map(d => ({ value: d.id, label: d.name })));
      setUsers(userRes.data.data.map(u => ({ value: u.id, label: u.name })));
      setLocations(locRes.data.data.map(l => ({ value: l.id, label: l.room_name })));
    } catch (error) {
      console.error('Error fetching master data:', error);
    }
  };

  const fetchEquipment = async () => {
    try {
      setLoading(true);
      const response = await equipmentAPI.getById(id);
      const data = response.data.data;
      
      // แปลงวันที่ให้ถูกต้อง - ใช้ substring แทน split เพื่อให้ได้ YYYY-MM-DD แน่นอน
      let purchaseDate = '';
      if (data.purchase_date) {
        const dateStr = data.purchase_date;
        if (dateStr.includes('T')) {
          purchaseDate = dateStr.split('T')[0];
        } else {
          purchaseDate = dateStr.substring(0, 10);
        }
      }
      
      setFormData({
        equipment_code: data.equipment_code,
        name: data.name,
        description: data.description || '',
        purchase_date: purchaseDate,
        purchase_price: data.purchase_price,
        useful_life_years: data.useful_life_years,
        responsible_user_id: data.responsible_user_id || '',
        location_id: data.location_id || '',
        department_id: data.department_id || '',
        status: data.status
      });
    } catch (error) {
      console.error('Error fetching equipment:', error);
      alert('ไม่พบข้อมูลครุภัณฑ์');
      navigate('/equipment');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSelectChange = (name) => (e) => {
    setFormData(prev => ({ ...prev, [name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    try {
      setLoading(true);
      
      // แปลงวันที่ให้เป็น format ที่ถูกต้อง (YYYY-MM-DD เวลา 00:00:00 local time)
      const dataToSend = {
        ...formData,
        purchase_date: formData.purchase_date // ส่งเป็น YYYY-MM-DD ตรงๆ
      };
      
      if (isEdit) {
        await equipmentAPI.update(id, dataToSend);
        alert('แก้ไขครุภัณฑ์สำเร็จ');
      } else {
        await equipmentAPI.create(dataToSend);
        alert('เพิ่มครุภัณฑ์สำเร็จ');
      }
      
      navigate('/equipment');
    } catch (error) {
      console.error('Error saving equipment:', error);
      alert('เกิดข้อผิดพลาดในการบันทึกข้อมูล');
    } finally {
      setLoading(false);
    }
  };

  const statusOptions = [
    { value: 'active', label: 'ใช้งาน' },
    { value: 'inactive', label: 'ไม่ใช้งาน' },
    { value: 'damaged', label: 'ชำรุด' },
    { value: 'disposed', label: 'จำหน่าย' },
  ];

  if (loading && isEdit) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="80vh">
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box>
      <Typography variant="h4" gutterBottom>
        {isEdit ? 'แก้ไขครุภัณฑ์' : 'เพิ่มครุภัณฑ์'}
      </Typography>

      <Card>
        <form onSubmit={handleSubmit}>
          <Grid container spacing={3}>
            <Grid item xs={12} md={6}>
              <TextField
                label="รหัสครุภัณฑ์"
                name="equipment_code"
                value={formData.equipment_code}
                onChange={handleChange}
                required
                disabled={isEdit}
              />
            </Grid>

            <Grid item xs={12} md={6}>
              <TextField
                label="ชื่อครุภัณฑ์"
                name="name"
                value={formData.name}
                onChange={handleChange}
                required
              />
            </Grid>

            <Grid item xs={12}>
              <TextField
                label="รายละเอียด"
                name="description"
                value={formData.description}
                onChange={handleChange}
                multiline
                rows={3}
              />
            </Grid>

            <Grid item xs={12} md={6}>
              <TextField
                label="วันที่ซื้อ"
                name="purchase_date"
                type="date"
                value={formData.purchase_date}
                onChange={handleChange}
                required
                InputLabelProps={{ shrink: true }}
              />
            </Grid>

            <Grid item xs={12} md={6}>
              <TextField
                label="ราคาซื้อ (บาท)"
                name="purchase_price"
                type="number"
                value={formData.purchase_price}
                onChange={handleChange}
                required
              />
            </Grid>

            <Grid item xs={12} md={6}>
              <TextField
                label="อายุการใช้งาน (ปี)"
                name="useful_life_years"
                type="number"
                value={formData.useful_life_years}
                onChange={handleChange}
                required
              />
            </Grid>

            <Grid item xs={12} md={6}>
              <Select
                label="แผนก"
                name="department_id"
                value={formData.department_id}
                onChange={handleSelectChange('department_id')}
                options={departments}
                required
              />
            </Grid>

            <Grid item xs={12} md={6}>
              <Select
                label="ผู้รับผิดชอบ"
                name="responsible_user_id"
                value={formData.responsible_user_id}
                onChange={handleSelectChange('responsible_user_id')}
                options={users}
              />
            </Grid>

            <Grid item xs={12} md={6}>
              <Select
                label="สถานที่"
                name="location_id"
                value={formData.location_id}
                onChange={handleSelectChange('location_id')}
                options={locations}
              />
            </Grid>

            <Grid item xs={12} md={6}>
              <Select
                label="สถานะ"
                name="status"
                value={formData.status}
                onChange={handleSelectChange('status')}
                options={statusOptions}
                required
              />
            </Grid>

            <Grid item xs={12}>
              <Box display="flex" gap={2} justifyContent="flex-end">
                <Button
                  variant="outlined"
                  onClick={() => navigate('/equipment')}
                >
                  ยกเลิก
                </Button>
                <Button
                  type="submit"
                  variant="contained"
                  disabled={loading}
                >
                  {loading ? 'กำลังบันทึก...' : 'บันทึก'}
                </Button>
              </Box>
            </Grid>
          </Grid>
        </form>
      </Card>
    </Box>
  );
};

export default EquipmentForm;
