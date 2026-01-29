import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  Box,
  Typography,
  CircularProgress,
  Grid,
  Alert,
  LinearProgress,
  FormControl,
  RadioGroup,
  FormControlLabel,
  Radio
} from '@mui/material';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CancelIcon from '@mui/icons-material/Cancel';
import WarningIcon from '@mui/icons-material/Warning';
import { Button, Card, TextField } from '../../shared';
import { inspectionAPI } from '../../services/api';

const InspectionDetail = () => {
  const { id } = useParams();
  const [loading, setLoading] = useState(true);
  const [inspection, setInspection] = useState(null);
  const [items, setItems] = useState([]);
  const [filter, setFilter] = useState('all');
  const [checkStatuses, setCheckStatuses] = useState({});
  const [notes, setNotes] = useState({});

  useEffect(() => {
    fetchData();
  }, [id, filter]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const params = filter !== 'all' ? { check_status: filter } : {};
      
      const [inspectionRes, itemsRes] = await Promise.all([
        inspectionAPI.getById(id),
        inspectionAPI.getItems(id, params)
      ]);
      
      setInspection(inspectionRes.data.data);
      setItems(itemsRes.data.data);
      
      // Initialize check statuses
      const statuses = {};
      const itemNotes = {};
      itemsRes.data.data.forEach(item => {
        statuses[item.equipment_id] = item.check_status || '';
        itemNotes[item.equipment_id] = item.notes || '';
      });
      setCheckStatuses(statuses);
      setNotes(itemNotes);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCheckStatusChange = (equipmentId, status) => {
    setCheckStatuses(prev => ({
      ...prev,
      [equipmentId]: status
    }));
  };

  const handleNoteChange = (equipmentId, note) => {
    setNotes(prev => ({
      ...prev,
      [equipmentId]: note
    }));
  };

  const handleSave = async (equipmentId) => {
    const status = checkStatuses[equipmentId];
    
    if (!status) {
      alert('กรุณาเลือกสถานะการตรวจสอบ');
      return;
    }

    try {
      await inspectionAPI.updateItem(id, {
        equipment_id: equipmentId,
        check_status: status,
        notes: notes[equipmentId] || '',
        checked_by: 1
      });
      
      // อัปเดต items แบบ realtime
      setItems(prevItems => 
        prevItems.map(item => 
          item.equipment_id === equipmentId
            ? { 
                ...item, 
                check_status: status, 
                notes: notes[equipmentId] || '',
                checked_at: new Date().toISOString(),
                checked_by_name: 'ผู้ใช้งาน'
              }
            : item
        )
      );
      
      // อัปเดตสถิติ
      setInspection(prev => ({
        ...prev,
        found_count: (prev.found_count || 0) + (status === 'found' ? 1 : 0),
        not_found_count: (prev.not_found_count || 0) + (status === 'not_found' ? 1 : 0),
        damaged_count: (prev.damaged_count || 0) + (status === 'damaged' ? 1 : 0),
        unchecked_count: (prev.unchecked_count || 0) - 1
      }));
      
      alert('✅ บันทึกสำเร็จ');
    } catch (error) {
      console.error('Error saving:', error);
      alert('❌ เกิดข้อผิดพลาด: ' + (error.response?.data?.error || error.message));
    }
  };

  const handleBatchSave = async () => {
    const itemsToUpdate = items
      .filter(item => checkStatuses[item.equipment_id])
      .map(item => ({
        equipment_id: item.equipment_id,
        check_status: checkStatuses[item.equipment_id],
        notes: notes[item.equipment_id] || ''
      }));

    if (itemsToUpdate.length === 0) {
      alert('กรุณาเลือกสถานะอย่างน้อย 1 รายการ');
      return;
    }

    if (!window.confirm(`ต้องการบันทึก ${itemsToUpdate.length} รายการหรือไม่?`)) {
      return;
    }

    try {
      await inspectionAPI.batchUpdateItems(id, {
        items: itemsToUpdate,
        checked_by: 1
      });
      
      // อัปเดต items แบบ realtime
      const now = new Date().toISOString();
      const updatedEquipmentIds = new Set(itemsToUpdate.map(i => i.equipment_id));
      
      setItems(prevItems => 
        prevItems.map(item => 
          updatedEquipmentIds.has(item.equipment_id)
            ? { 
                ...item, 
                check_status: checkStatuses[item.equipment_id],
                notes: notes[item.equipment_id] || '',
                checked_at: now,
                checked_by_name: 'ผู้ใช้งาน'
              }
            : item
        )
      );
      
      fetchData();
      
      alert(`✅ บันทึกสำเร็จ ${itemsToUpdate.length} รายการ`);
    } catch (error) {
      console.error('Error batch saving:', error);
      alert('❌ เกิดข้อผิดพลาด: ' + (error.response?.data?.error || error.message));
    }
  };

  const handleUpdateStatus = async (newStatus) => {
    if (window.confirm(`ต้องการเปลี่ยนสถานะเป็น "${newStatus}" หรือไม่?`)) {
      try {
        await inspectionAPI.updateStatus(id, { status: newStatus });
        alert('เปลี่ยนสถานะสำเร็จ');
        fetchData();
      } catch (error) {
        console.error('Error updating status:', error);
        alert('เกิดข้อผิดพลาด');
      }
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'found':
        return <CheckCircleIcon color="success" />;
      case 'not_found':
        return <CancelIcon color="error" />;
      case 'damaged':
        return <WarningIcon color="warning" />;
      default:
        return null;
    }
  };

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="80vh">
        <CircularProgress />
      </Box>
    );
  }

  if (!inspection) return null;

  const progress = inspection.total_items > 0 
    ? ((inspection.total_items - (inspection.unchecked_count || 0)) / inspection.total_items * 100)
    : 0;

  return (
    <Box>
      <Typography variant="h4" gutterBottom>
        การตรวจนับครุภัณฑ์ประจำปี {inspection.inspection_year}
      </Typography>

      <Grid container spacing={3} mb={3}>
        <Grid item xs={12} md={8}>
          <Card>
            <Typography variant="h6" gutterBottom>
              {inspection.department_name}
            </Typography>
            
            <Box mb={2}>
              <Box display="flex" justifyContent="space-between" mb={1}>
                <Typography variant="body2">
                  ความคืบหน้า: {inspection.total_items - (inspection.unchecked_count || 0)} / {inspection.total_items}
                </Typography>
                <Typography variant="body2">
                  {progress.toFixed(0)}%
                </Typography>
              </Box>
              <LinearProgress variant="determinate" value={progress} />
            </Box>

            <Grid container spacing={2}>
              <Grid item xs={3}>
                <Box textAlign="center">
                  <Typography variant="h4" color="success.main">
                    {inspection.found_count || 0}
                  </Typography>
                  <Typography variant="caption">พบ</Typography>
                </Box>
              </Grid>
              <Grid item xs={3}>
                <Box textAlign="center">
                  <Typography variant="h4" color="error.main">
                    {inspection.not_found_count || 0}
                  </Typography>
                  <Typography variant="caption">ไม่พบ</Typography>
                </Box>
              </Grid>
              <Grid item xs={3}>
                <Box textAlign="center">
                  <Typography variant="h4" color="warning.main">
                    {inspection.damaged_count || 0}
                  </Typography>
                  <Typography variant="caption">ชำรุด</Typography>
                </Box>
              </Grid>
              <Grid item xs={3}>
                <Box textAlign="center">
                  <Typography variant="h4" color="text.secondary">
                    {inspection.unchecked_count || 0}
                  </Typography>
                  <Typography variant="caption">ยังไม่ตรวจ</Typography>
                </Box>
              </Grid>
            </Grid>
          </Card>
        </Grid>

        <Grid item xs={12} md={4}>
          <Card>
            <Typography variant="h6" gutterBottom>การจัดการ</Typography>
            
            <Box display="flex" flexDirection="column" gap={1}>
              {inspection.status === 'planning' && (
                <Button 
                  variant="contained" 
                  onClick={() => handleUpdateStatus('in_progress')}
                  fullWidth
                >
                  เริ่มการตรวจนับ
                </Button>
              )}
              
              {inspection.status === 'in_progress' && (
                <>
                  <Button 
                    variant="contained" 
                    color="success"
                    onClick={handleBatchSave}
                    fullWidth
                  >
                    บันทึกทั้งหมด
                  </Button>
                  <Button 
                    variant="contained" 
                    onClick={() => handleUpdateStatus('completed')}
                    fullWidth
                    disabled={inspection.unchecked_count > 0}
                  >
                    เสร็จสิ้นการตรวจนับ
                  </Button>
                  {inspection.unchecked_count > 0 && (
                    <Typography variant="caption" color="error" align="center">
                      ยังมี {inspection.unchecked_count} รายการที่ยังไม่ได้ตรวจ
                    </Typography>
                  )}
                </>
              )}
              
              {inspection.status === 'completed' && (
                <>
                  <Alert severity="success" sx={{ mb: 1 }}>
                    การตรวจนับเสร็จสิ้นแล้ว
                  </Alert>
                  <Button 
                    variant="outlined" 
                    onClick={() => handleUpdateStatus('in_progress')}
                    fullWidth
                  >
                    เปิดการตรวจนับอีกครั้ง
                  </Button>
                </>
              )}
            </Box>
          </Card>
        </Grid>
      </Grid>

      {/* Filter */}
      <Card sx={{ mb: 2 }}>
        <Box display="flex" gap={1}>
          <Button 
            variant={filter === 'all' ? 'contained' : 'outlined'} 
            size="small"
            onClick={() => setFilter('all')}
          >
            ทั้งหมด ({inspection.total_items})
          </Button>
          <Button 
            variant={filter === 'unchecked' ? 'contained' : 'outlined'} 
            size="small"
            onClick={() => setFilter('unchecked')}
          >
            ยังไม่ตรวจ ({inspection.unchecked_count || 0})
          </Button>
          <Button 
            variant={filter === 'found' ? 'contained' : 'outlined'} 
            size="small"
            onClick={() => setFilter('found')}
            color="success"
          >
            พบ ({inspection.found_count || 0})
          </Button>
          <Button 
            variant={filter === 'not_found' ? 'contained' : 'outlined'} 
            size="small"
            onClick={() => setFilter('not_found')}
            color="error"
          >
            ไม่พบ ({inspection.not_found_count || 0})
          </Button>
          <Button 
            variant={filter === 'damaged' ? 'contained' : 'outlined'} 
            size="small"
            onClick={() => setFilter('damaged')}
            color="warning"
          >
            ชำรุด ({inspection.damaged_count || 0})
          </Button>
        </Box>
      </Card>

      {/* Items List - จัดกลุ่มตามแผนก */}
      {items.length === 0 ? (
        <Alert severity="info">ไม่มีรายการครุภัณฑ์ที่ต้องตรวจนับ</Alert>
      ) : (
        <>
          {Object.entries(
            items.reduce((groups, item) => {
              const dept = item.department_name || 'ไม่ระบุแผนก';
              if (!groups[dept]) groups[dept] = [];
              groups[dept].push(item);
              return groups;
            }, {})
          ).map(([deptName, deptItems]) => (
            <Box key={deptName} mb={3}>
              <Card sx={{ mb: 2, bgcolor: 'primary.main', color: 'white' }}>
                <Typography variant="h6">
                  {deptName} ({deptItems.length} รายการ)
                </Typography>
              </Card>
              
              <Grid container spacing={2}>
                {deptItems.map((item) => (
                  <Grid item xs={12} key={item.equipment_id}>
                    <Card>
                      <Box display="flex" alignItems="start" gap={2}>
                        <Box flexGrow={1}>
                          <Typography variant="h6">
                            {item.equipment_code} - {item.equipment_name}
                          </Typography>
                          <Typography variant="body2" color="text.secondary">
                            ผู้รับผิดชอบ: {item.responsible_user_name || '-'} | 
                            สถานที่: {item.location_name || '-'}
                          </Typography>
                          
                          {item.checked_at && (
                            <Box mt={1} display="flex" alignItems="center" gap={1}>
                              {getStatusIcon(item.check_status)}
                              <Typography variant="caption">
                                ตรวจโดย: {item.checked_by_name} | {new Date(item.checked_at).toLocaleString('th-TH')}
                              </Typography>
                            </Box>
                          )}
                        </Box>

                        {inspection.status === 'in_progress' && (
                          <Box minWidth={400}>
                            <FormControl component="fieldset">
                              <RadioGroup
                                row
                                value={checkStatuses[item.equipment_id] || ''}
                                onChange={(e) => handleCheckStatusChange(item.equipment_id, e.target.value)}
                              >
                                <FormControlLabel 
                                  value="found" 
                                  control={<Radio color="success" />} 
                                  label="พบ" 
                                />
                                <FormControlLabel 
                                  value="not_found" 
                                  control={<Radio color="error" />} 
                                  label="ไม่พบ" 
                                />
                                <FormControlLabel 
                                  value="damaged" 
                                  control={<Radio color="warning" />} 
                                  label="ชำรุด" 
                                />
                              </RadioGroup>
                            </FormControl>
                            
                            <TextField
                              size="small"
                              placeholder="หมายเหตุ"
                              value={notes[item.equipment_id] || ''}
                              onChange={(e) => handleNoteChange(item.equipment_id, e.target.value)}
                              sx={{ mt: 1, mb: 1 }}
                            />
                            
                            <Button 
                              size="small" 
                              variant="contained"
                              onClick={() => handleSave(item.equipment_id)}
                              disabled={!checkStatuses[item.equipment_id]}
                              fullWidth
                            >
                              บันทึก
                            </Button>
                          </Box>
                        )}

                        {item.checked_at && item.notes && (
                          <Box>
                            <Typography variant="caption" color="text.secondary">
                              หมายเหตุ: {item.notes}
                            </Typography>
                          </Box>
                        )}
                      </Box>
                    </Card>
                  </Grid>
                ))}
              </Grid>
            </Box>
          ))}
        </>
      )}
    </Box>
  );
};

export default InspectionDetail;
