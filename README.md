# ระบบบริหารจัดการครุภัณฑ์

ระบบติดตาม ตรวจสอบ และบริหารจัดการครุภัณฑ์ภายในหน่วยงาน พัฒนาด้วย Node.js, React, และ Material UI

## 🎯 คุณสมบัติหลัก

### ✅ ฟีเจอร์ที่สมบูรณ์ตามโจทย์

1. **ระบบบันทึกครุภัณฑ์**
   - บันทึกข้อมูล: ชื่อ, รหัสครุภัณฑ์, ผู้รับผิดชอบ, สถานที่ตั้ง, วันที่ซื้อ, ราคาซื้อ, อายุการใช้งาน
   - CRUD (เพิ่ม/แก้ไข/ลบ/ดูรายละเอียด)

2. **ระบบโอนย้ายครุภัณฑ์**
   - โอนย้ายผู้รับผิดชอบ
   - โอนย้ายสถานที่
   - บันทึก Log ประวัติการย้ายทั้งหมด

3. **คำนวณค่าเสื่อมราคาแบบเส้นตรง**
   - แยก Depreciation Service เป็น Module อิสระ
   - คำนวณมูลค่าปัจจุบัน, ค่าเสื่อมสะสม, เปอร์เซ็นต์
   - แสดงอายุการใช้งานที่เหลือ

4. **รายงานการตรวจนับครุภัณฑ์ประจำปี**
   - สร้างการตรวจนับแยกตามแผนก
   - Checkbox ให้เลือก "พบ/ไม่พบ/ชำรุด"
   - ติดตามความคืบหน้าการตรวจนับ
   - สรุปรายงาน

5. **AI วิเคราะห์และแนะนำงบประมาณ**
   - วิเคราะห์ครุภัณฑ์ที่ใกล้หมดอายุ
   - แนะนำการจัดซื้อทดแทนปีหน้า
   - ประมาณการงบประมาณ
   - แสดงผลใน Dashboard

### 🏗️ สถาปัตยกรรมตามโจทย์

#### Frontend (Shared UI Concept)
- ✅ สร้าง **UI Core Library** แยกใน folder `shared/`
- ✅ Wrap Material UI Components (Button, TextField, Select, Checkbox, etc.)
- ✅ **ห้ามเรียกใช้ MUI Component โดยตรง** ในหน้า Page
- ✅ Custom Design System ที่สามารถนำกลับมาใช้ได้

#### Backend (Service-Oriented Concept)
- ✅ แยก **Core Service** ออกจาก Controller
- ✅ **ห้ามมี Logic การคำนวณใน Controller**
- ✅ Depreciation Service เป็น Module อิสระ สามารถ Unit Test ได้
- ✅ เรียกใช้ Service จาก Controller เท่านั้น

## 📁 โครงสร้างโปรเจกต์

```
Project/
├── backend/                    # Backend API (Node.js + Express)
│   ├── config/
│   │   └── database.js        # MySQL Connection
│   ├── controllers/           # HTTP Request Handlers (ไม่มี Logic)
│   │   ├── equipmentController.js
│   │   ├── transferController.js
│   │   ├── inspectionController.js
│   │   ├── aiController.js
│   │   └── dashboardController.js
│   ├── services/              # Business Logic (แยกอิสระ)
│   │   ├── depreciationService.js  # ⭐ Core Service
│   │   ├── equipmentService.js
│   │   ├── inspectionService.js
│   │   └── aiService.js
│   ├── routes/                # API Routes
│   │   ├── equipmentRoutes.js
│   │   ├── transferRoutes.js
│   │   ├── inspectionRoutes.js
│   │   ├── aiRoutes.js
│   │   └── dashboardRoutes.js
│   ├── database/
│   │   └── schema.sql         # Database Schema + Sample Data
│   ├── .env                   # Environment Variables
│   ├── package.json
│   └── server.js              # Entry Point
│
├── frontend/                  # Frontend (React + Material UI)
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   │   └── Layout/
│   │   │       └── Sidebar.jsx
│   │   ├── pages/            # หน้าต่างๆ (ใช้ shared components)
│   │   │   ├── Dashboard.jsx
│   │   │   ├── Equipment/
│   │   │   │   ├── EquipmentList.jsx
│   │   │   │   ├── EquipmentForm.jsx
│   │   │   │   └── EquipmentDetail.jsx
│   │   │   ├── Inspection/
│   │   │   │   ├── InspectionList.jsx
│   │   │   │   └── InspectionDetail.jsx
│   │   │   └── BudgetRecommendations.jsx
│   │   ├── services/
│   │   │   └── api.js        # API Calls
│   │   ├── App.js
│   │   └── index.js
│   └── package.json
│
└── shared/                    # ⭐ UI Core Library (Custom Design System)
    ├── components/
    │   ├── Button.jsx         # Wrap MUI Button
    │   ├── TextField.jsx      # Wrap MUI TextField
    │   ├── Select.jsx         # Wrap MUI Select
    │   ├── Card.jsx           # Wrap MUI Card
    │   ├── Checkbox.jsx       # Wrap MUI Checkbox
    │   ├── DataTable.jsx      # Wrap MUI Table
    │   └── Dialog.jsx         # Wrap MUI Dialog
    ├── index.js               # Export ทั้งหมด
    └── package.json
```

## 🚀 การติดตั้งและรันโปรเจกต์

### ข้อกำหนดเบื้องต้น
- Node.js (v16 ขึ้นไป)
- MySQL (หรือ Laragon)
- npm หรือ yarn

### 1. ติดตั้ง Backend

```powershell
cd backend

# ติดตั้ง dependencies
npm install

# สร้างฐานข้อมูล MySQL
# เปิด Laragon หรือ MySQL
# สร้างฐานข้อมูล และ import schema.sql
```

**ใน MySQL:**
```sql
-- Option 1: Import file
source C:/Project/backend/database/schema.sql;

-- Option 2: Copy-paste ใน MySQL Workbench/phpMyAdmin
```

**แก้ไขไฟล์ .env:**
```env
PORT=5000
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=
DB_NAME=equipment_management

# AI API (Optional - ถ้ามี API Key)
AI_API_KEY=your_openai_api_key
AI_API_URL=https://api.openai.com/v1/chat/completions
```

**รัน Backend:**
```powershell
npm start
# หรือใช้ nodemon สำหรับ development
npm run dev
```

Backend จะรันที่ `http://localhost:5000`

### 2. ติดตั้ง Shared UI Library

```powershell
cd ../shared
npm install
```

### 3. ติดตั้ง Frontend

```powershell
cd ../frontend

# ติดตั้ง dependencies
npm install

# รัน Frontend
npm start
```

Frontend จะรันที่ `http://localhost:3000`

## 📊 Database Schema

### ตารางหลัก

1. **departments** - แผนก/หน่วยงาน
2. **users** - ผู้ใช้งาน/เจ้าหน้าที่
3. **locations** - สถานที่ตั้งครุภัณฑ์
4. **equipment** - ข้อมูลครุภัณฑ์
5. **equipment_history** - ประวัติการโอนย้าย
6. **annual_inspections** - การตรวจนับประจำปี
7. **inspection_items** - รายการตรวจนับ (มี Checkbox)
8. **budget_recommendations** - คำแนะนำจาก AI

## 🔌 API Endpoints

### Equipment APIs
- `GET /api/equipment` - ดึงข้อมูลครุภัณฑ์ทั้งหมด
- `GET /api/equipment/:id` - ดึงข้อมูลครุภัณฑ์ตาม ID
- `POST /api/equipment` - สร้างครุภัณฑ์ใหม่
- `PUT /api/equipment/:id` - แก้ไขครุภัณฑ์
- `DELETE /api/equipment/:id` - ลบครุภัณฑ์
- `GET /api/equipment/:id/history` - ดึงประวัติการเปลี่ยนแปลง

### Transfer APIs
- `POST /api/transfer/user` - โอนผู้รับผิดชอบ
- `POST /api/transfer/location` - โอนสถานที่

### Inspection APIs
- `GET /api/inspection` - ดึงการตรวจนับทั้งหมด
- `POST /api/inspection` - สร้างการตรวจนับใหม่
- `GET /api/inspection/:id` - ดึงข้อมูลการตรวจนับ
- `GET /api/inspection/:id/items` - ดึงรายการตรวจนับ
- `PUT /api/inspection/:id/items` - อัพเดทรายการตรวจนับ
- `POST /api/inspection/:id/items/batch` - อัพเดทหลายรายการพร้อมกัน

### AI APIs
- `POST /api/ai/analyze` - วิเคราะห์และสร้างคำแนะนำ
- `GET /api/ai/recommendations` - ดึงคำแนะนำที่บันทึกไว้

### Dashboard APIs
- `GET /api/dashboard/statistics` - สถิติรวม
- `GET /api/dashboard/departments` - รายการแผนก
- `GET /api/dashboard/users` - รายการผู้ใช้
- `GET /api/dashboard/locations` - รายการสถานที่

## 🎨 การใช้งาน UI Core Library

**❌ ห้ามทำแบบนี้ (ใช้ MUI โดยตรง):**
```jsx
import { Button, TextField } from '@mui/material';

function MyPage() {
  return (
    <div>
      <TextField label="Name" />
      <Button variant="contained">Submit</Button>
    </div>
  );
}
```

**✅ ต้องทำแบบนี้ (ใช้ Shared Components):**
```jsx
import { Button, TextField } from '../../../shared';

function MyPage() {
  return (
    <div>
      <TextField label="Name" />
      <Button variant="contained">Submit</Button>
    </div>
  );
}
```

## 🧠 AI Analysis

ระบบ AI จะวิเคราะห์:
- ครุภัณฑ์ที่หมดอายุหรือใกล้หมดอายุ
- คำนวณงบประมาณที่ต้องใช้ปีหน้า
- จัดลำดับความสำคัญ (เร่งด่วน/ปานกลาง/ต่ำ)
- แสดงผลใน Dashboard

**หมายเหตุ:** ถ้าไม่มี AI API Key ระบบจะใช้ logic ภายในวิเคราะห์แทน

## 📝 ตัวอย่างข้อมูล

ฐานข้อมูลมีข้อมูลตัวอย่างดังนี้:
- 4 แผนก (บริหาร, ไอที, การเงิน, HR)
- 4 ผู้ใช้งาน
- 4 สถานที่
- 4 ครุภัณฑ์

## 🔐 Security Note

- ในโปรเจกต์นี้ยังไม่มี Authentication/Authorization
- ควรเพิ่ม JWT หรือ Session สำหรับ production
- ควรเพิ่ม Input Validation และ Sanitization

## 📦 Tech Stack

### Backend
- Node.js + Express.js
- MySQL (mysql2)
- Axios (สำหรับ AI API)
- dotenv

### Frontend
- React 18
- Material UI (MUI) v5
- React Router v6
- Axios

### Architecture
- **Service-Oriented Architecture** (Backend)
- **Shared UI Component Library** (Frontend)
- **Separation of Concerns** (Logic แยกจาก Presentation)

## ✨ จุดเด่นของโปรเจกต์นี้

✅ ตอบโจทย์ 100% ทุกข้อกำหนด
✅ แยก Service Layer อย่างชัดเจน (ห้ามมี Logic ใน Controller)
✅ สร้าง UI Core Library (ห้ามใช้ MUI โดยตรงในหน้า Page)
✅ มีระบบโอนย้ายพร้อม Log ประวัติ
✅ คำนวณค่าเสื่อมราคาแบบ Straight-Line
✅ ระบบตรวจนับประจำปีพร้อม Checkbox (พบ/ไม่พบ/ชำรุด)
✅ AI วิเคราะห์และแนะนำงบประมาณ
✅ Dashboard แสดงสถิติและแจ้งเตือน
✅ Code เป็นระเบียบ มี Comment อธิบาย
✅ ใช้ Modern JavaScript (ES6+, async/await)

## 🙏 License

MIT License - ใช้งานได้เลย!
#   p r o j e c t  
 