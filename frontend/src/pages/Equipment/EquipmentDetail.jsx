import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Box,
  Typography,
  Grid,
  CircularProgress,
  Divider,
  Chip,
  List,
  ListItem,
  ListItemText
} from '@mui/material';
import EditIcon from '@mui/icons-material/Edit';
import SwapHorizIcon from '@mui/icons-material/SwapHoriz';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import { Button, Card, Dialog, Select } from '../../shared';
import { equipmentAPI, transferAPI, dashboardAPI } from '../../services/api';

const EquipmentDetail = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  
  const [loading, setLoading] = useState(true);
  const [equipment, setEquipment] = useState(null);
  const [history, setHistory] = useState([]);
  const [users, setUsers] = useState([]);
  const [locations, setLocations] = useState([]);
  
  const [transferUserDialog, setTransferUserDialog] = useState(false);
  const [transferLocationDialog, setTransferLocationDialog] = useState(false);
  const [selectedUser, setSelectedUser] = useState('');
  const [selectedLocation, setSelectedLocation] = useState('');
  const [transferNotes, setTransferNotes] = useState('');

  useEffect(() => {
    fetchData();
    fetchMasterData();
  }, [id]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [equipRes, historyRes] = await Promise.all([
        equipmentAPI.getById(id),
        equipmentAPI.getHistory(id)
      ]);
      
      setEquipment(equipRes.data.data);
      setHistory(historyRes.data.data);
    } catch (error) {
      console.error('Error fetching data:', error);
      alert('ไม่พบข้อมูลครุภัณฑ์');
      navigate('/equipment');
    } finally {
      setLoading(false);
    }
  };

  const fetchMasterData = async () => {
    try {
      const [userRes, locRes] = await Promise.all([
        dashboardAPI.getUsers(),
        dashboardAPI.getLocations()
      ]);

      setUsers(userRes.data.data.map(u => ({ value: u.id, label: u.name })));
      setLocations(locRes.data.data.map(l => ({ value: l.id, label: l.room_name })));
    } catch (error) {
      console.error('Error fetching master data:', error);
    }
  };

  const handleTransferUser = async () => {
    if (!selectedUser) {
      alert('กรุณาเลือกผู้รับผิดชอบ');
      return;
    }

    try {
      await transferAPI.transferUser({
        equipment_id: id,
        to_user_id: selectedUser,
        notes: transferNotes,
        created_by: 1
      });
      
      alert('โอนย้ายผู้รับผิดชอบสำเร็จ');
      setTransferUserDialog(false);
      setSelectedUser('');
      setTransferNotes('');
      fetchData();
    } catch (error) {
      console.error('Error transferring user:', error);
      alert('เกิดข้อผิดพลาดในการโอนย้าย');
    }
  };

  const handleTransferLocation = async () => {
    if (!selectedLocation) {
      alert('กรุณาเลือกสถานที่');
      return;
    }

    try {
      await transferAPI.transferLocation({
        equipment_id: id,
        to_location_id: selectedLocation,
        notes: transferNotes,
        created_by: 1
      });
      
      alert('โอนย้ายสถานที่สำเร็จ');
      setTransferLocationDialog(false);
      setSelectedLocation('');
      setTransferNotes('');
      fetchData();
    } catch (error) {
      console.error('Error transferring location:', error);
      alert('เกิดข้อผิดพลาดในการโอนย้าย');
    }
  };

  const formatCurrency = (value) => {
    return new Intl.NumberFormat('th-TH', { 
      style: 'currency', 
      currency: 'THB' 
    }).format(value);
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('th-TH', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const getActionLabel = (action) => {
    const labels = {
      created: 'สร้างครุภัณฑ์',
      transfer_user: 'โอนย้ายผู้รับผิดชอบ',
      transfer_location: 'โอนย้ายสถานที่',
      status_change: 'เปลี่ยนสถานะ'
    };
    return labels[action] || action;
  };

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="80vh">
        <CircularProgress />
      </Box>
    );
  }

  if (!equipment) return null;

  return (
    <Box>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
        <Typography variant="h4">
          รายละเอียดครุภัณฑ์
        </Typography>
        <Box display="flex" gap={2}>
          <Button
            variant="outlined"
            startIcon={<SwapHorizIcon />}
            onClick={() => setTransferUserDialog(true)}
          >
            โอนผู้รับผิดชอบ
          </Button>
          <Button
            variant="outlined"
            startIcon={<LocationOnIcon />}
            onClick={() => setTransferLocationDialog(true)}
          >
            โอนสถานที่
          </Button>
          <Button
            variant="contained"
            startIcon={<EditIcon />}
            onClick={() => navigate(`/equipment/${id}/edit`)}
          >
            แก้ไข
          </Button>
        </Box>
      </Box>

      <Grid container spacing={3}>
        <Grid item xs={12} md={6}>
          <Card>
            <Typography variant="h6" gutterBottom>ข้อมูลทั่วไป</Typography>
            <Divider sx={{ mb: 2 }} />
            
            <Box mb={2}>
              <Typography color="text.secondary">รหัสครุภัณฑ์</Typography>
              <Typography variant="h6">{equipment.equipment_code}</Typography>
            </Box>
            
            <Box mb={2}>
              <Typography color="text.secondary">ชื่อครุภัณฑ์</Typography>
              <Typography>{equipment.name}</Typography>
            </Box>
            
            {equipment.description && (
              <Box mb={2}>
                <Typography color="text.secondary">รายละเอียด</Typography>
                <Typography>{equipment.description}</Typography>
              </Box>
            )}
            
            <Box mb={2}>
              <Typography color="text.secondary">สถานะ</Typography>
              <Chip label={equipment.status} color="primary" size="small" />
            </Box>
          </Card>
        </Grid>

        <Grid item xs={12} md={6}>
          <Card>
            <Typography variant="h6" gutterBottom>ข้อมูลการเงิน</Typography>
            <Divider sx={{ mb: 2 }} />
            
            <Box mb={2}>
              <Typography color="text.secondary">วันที่ซื้อ</Typography>
              <Typography>{formatDate(equipment.purchase_date)}</Typography>
            </Box>
            
            <Box mb={2}>
              <Typography color="text.secondary">ราคาซื้อ</Typography>
              <Typography variant="h6" color="primary">
                {formatCurrency(equipment.purchase_price)}
              </Typography>
            </Box>
            
            <Box mb={2}>
              <Typography color="text.secondary">มูลค่าปัจจุบัน</Typography>
              <Typography variant="h6" color="secondary">
                {formatCurrency(equipment.depreciation?.currentValue || 0)}
              </Typography>
            </Box>
            
            <Box mb={2}>
              <Typography color="text.secondary">ค่าเสื่อมราคา</Typography>
              <Typography>
                {equipment.depreciation?.depreciationPercentage.toFixed(2)}%
                {equipment.depreciation?.isFullyDepreciated && (
                  <Chip label="หมดอายุแล้ว" color="error" size="small" sx={{ ml: 1 }} />
                )}
              </Typography>
            </Box>
            
            <Box mb={2}>
              <Typography color="text.secondary">อายุการใช้งาน</Typography>
              <Typography>
                {equipment.useful_life_years} ปี 
                (ใช้มาแล้ว {equipment.depreciation?.yearsUsed.toFixed(1)} ปี, 
                เหลือ {equipment.depreciation?.remainingYears.toFixed(1)} ปี)
              </Typography>
            </Box>
          </Card>
        </Grid>

        <Grid item xs={12} md={6}>
          <Card>
            <Typography variant="h6" gutterBottom>ข้อมูลผู้รับผิดชอบ</Typography>
            <Divider sx={{ mb: 2 }} />
            
            <Box mb={2}>
              <Typography color="text.secondary">แผนก</Typography>
              <Typography>{equipment.department_name || '-'}</Typography>
            </Box>
            
            <Box mb={2}>
              <Typography color="text.secondary">ผู้รับผิดชอบ</Typography>
              <Typography>{equipment.responsible_user_name || '-'}</Typography>
            </Box>
            
            <Box mb={2}>
              <Typography color="text.secondary">สถานที่</Typography>
              <Typography>{equipment.location_name || '-'}</Typography>
            </Box>
          </Card>
        </Grid>

        <Grid item xs={12} md={6}>
          <Card>
            <Typography variant="h6" gutterBottom>ประวัติการเปลี่ยนแปลง</Typography>
            <Divider sx={{ mb: 2 }} />
            
            {history.length === 0 ? (
              <Typography color="text.secondary">ไม่มีประวัติการเปลี่ยนแปลง</Typography>
            ) : (
              <List>
                {history.map((item, index) => (
                  <ListItem 
                    key={index}
                    sx={{ 
                      flexDirection: 'column', 
                      alignItems: 'flex-start',
                      borderLeft: '3px solid',
                      borderColor: 'primary.main',
                      mb: 2,
                      pl: 2
                    }}
                  >
                    <Typography variant="subtitle2" fontWeight="bold">
                      {getActionLabel(item.action_type)}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {formatDate(item.created_at)}
                    </Typography>
                    {item.action_type === 'transfer_user' && (
                      <Typography variant="body2" color="text.secondary">
                        {item.from_user_name} → {item.to_user_name}
                      </Typography>
                    )}
                    {item.action_type === 'transfer_location' && (
                      <Typography variant="body2" color="text.secondary">
                        {item.from_location_name} → {item.to_location_name}
                      </Typography>
                    )}
                    {item.action_type === 'updated' && item.changes && (
                      <Box sx={{ mt: 1 }}>
                        {Object.entries(JSON.parse(item.changes)).map(([field, change]) => (
                          <Typography key={field} variant="body2" color="text.secondary">
                            {field === 'name' && `ชื่อ: ${change.old} → ${change.new}`}
                            {field === 'description' && `รายละเอียด: ${change.old} → ${change.new}`}
                            {field === 'purchase_price' && `ราคา: ${formatCurrency(change.old)} → ${formatCurrency(change.new)}`}
                            {field === 'useful_life_years' && `อายุการใช้งาน: ${change.old} ปี → ${change.new} ปี`}
                            {field === 'status' && `สถานะ: ${change.old} → ${change.new}`}
                            {field === 'department' && `แผนก: ${change.old} → ${change.new}`}
                            {field === 'responsible_user' && `ผู้รับผิดชอบ: ${change.old} → ${change.new}`}
                            {field === 'location' && `สถานที่: ${change.old} → ${change.new}`}
                          </Typography>
                        ))}
                      </Box>
                    )}
                    {item.notes && (
                      <Typography variant="body2" sx={{ mt: 0.5 }}>
                        {item.notes}
                      </Typography>
                    )}
                  </ListItem>
                ))}
              </List>
            )}
          </Card>
        </Grid>
      </Grid>

      {/* Transfer User Dialog */}
      <Dialog
        open={transferUserDialog}
        onClose={() => setTransferUserDialog(false)}
        title="โอนย้ายผู้รับผิดชอบ"
        actions={
          <>
            <Button variant="outlined" onClick={() => setTransferUserDialog(false)}>
              ยกเลิก
            </Button>
            <Button variant="contained" onClick={handleTransferUser}>
              ยืนยัน
            </Button>
          </>
        }
      >
        <Box>
          <Typography mb={2}>ผู้รับผิดชอบปัจจุบัน: {equipment.responsible_user_name || '-'}</Typography>
          <Select
            label="โอนไปยัง"
            value={selectedUser}
            onChange={(e) => setSelectedUser(e.target.value)}
            options={users}
            sx={{ mb: 2 }}
          />
        </Box>
      </Dialog>

      {/* Transfer Location Dialog */}
      <Dialog
        open={transferLocationDialog}
        onClose={() => setTransferLocationDialog(false)}
        title="โอนย้ายสถานที่"
        actions={
          <>
            <Button variant="outlined" onClick={() => setTransferLocationDialog(false)}>
              ยกเลิก
            </Button>
            <Button variant="contained" onClick={handleTransferLocation}>
              ยืนยัน
            </Button>
          </>
        }
      >
        <Box>
          <Typography mb={2}>สถานที่ปัจจุบัน: {equipment.location_name || '-'}</Typography>
          <Select
            label="โอนไปยัง"
            value={selectedLocation}
            onChange={(e) => setSelectedLocation(e.target.value)}
            options={locations}
            sx={{ mb: 2 }}
          />
        </Box>
      </Dialog>
    </Box>
  );
};

export default EquipmentDetail;
