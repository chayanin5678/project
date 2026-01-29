import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Box } from '@mui/material';
import Sidebar from './components/Layout/Sidebar';
import Dashboard from './pages/Dashboard';
import EquipmentList from './pages/Equipment/EquipmentList';
import EquipmentForm from './pages/Equipment/EquipmentForm';
import EquipmentDetail from './pages/Equipment/EquipmentDetail';
import InspectionList from './pages/Inspection/InspectionList';
import InspectionDetail from './pages/Inspection/InspectionDetail';
import BudgetRecommendations from './pages/BudgetRecommendations';

function App() {
  return (
    <Router>
      <Box sx={{ display: 'flex' }}>
        <Sidebar />
        <Box component="main" sx={{ flexGrow: 1, p: 3, mt: 8 }}>
          <Routes>
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/equipment" element={<EquipmentList />} />
            <Route path="/equipment/new" element={<EquipmentForm />} />
            <Route path="/equipment/:id" element={<EquipmentDetail />} />
            <Route path="/equipment/:id/edit" element={<EquipmentForm />} />
            <Route path="/inspection" element={<InspectionList />} />
            <Route path="/inspection/:id" element={<InspectionDetail />} />
            <Route path="/budget" element={<BudgetRecommendations />} />
          </Routes>
        </Box>
      </Box>
    </Router>
  );
}

export default App;
