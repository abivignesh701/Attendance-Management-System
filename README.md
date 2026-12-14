# Attendance Management System (MERN Architecture — Database-Free Demo)

A modern, responsive, role-based **Attendance Management System** designed for colleges and educational institutions. Built with **React.js (Vite + Tailwind CSS)**, **Recharts**, **Lucide React**, and a modular **Node.js + Express.js** REST API, this version operates completely **without MongoDB or external database configuration** using a centralized `localStorage` persistence layer on the frontend and an in-memory mock repository on the backend.

---

## Features

### Role-Based Access Control (RBAC)
- **Demo Authentication**: Role-based login with session persistence (`localStorage`), protected routes, automatic role redirection, and unauthorized access handling.
- **Admin Portal**:
  - **Analytics Dashboard**: 8 key metrics (Total Students, Total Teachers, Total Departments, Total Classes, Today's Attendance %, Present, Absent, Late) + 4 interactive Recharts visualizations (Monthly Attendance Trend, Department-Wise Comparison, Present vs Absent Distribution, Class-Wise Statistics).
  - **Student Management**: Add, edit, delete, view student profile & attendance summary modal, search, filter by department/class, sort, and paginate.
  - **Teacher Management**: Add, edit, delete, search, filter by department, and assign faculty to classes.
  - **Department & Class Management**: Full CRUD for departments and classes, teacher assignment, and class roster assignment.
  - **Attendance Overview & Corrections**: Institution-wide attendance filtering (date, department, class, student, status) and authorized record corrections.
  - **Reports & CSV Export**: Date-range filters, Department-wise, Class-wise, Monthly, and Individual Student reports (highlighting <75% attendance) with one-click CSV download.
  - **Reset Demo Data**: Restore the initial sample dataset at any time from the sidebar.
- **Teacher Portal**:
  - **Faculty Dashboard**: Assigned classes, enrolled student count, today's submissions, and class attendance bar chart.
  - **Mark Attendance**: Select assigned class and date, mark `Present`, `Absent`, or `Late` with optional remarks, bulk actions (`Mark All Present/Absent/Late`), confirmation dialog before submission, duplicate prevention (`studentId + classId + dateKey`), and authorized edits.
  - **Attendance History & Reports**: Filterable class-scoped history and CSV export.
- **Student Portal**:
  - **Personalized Dashboard**: Academic profile, overall attendance percentage, Present/Absent/Late counts, and monthly attendance chart.
  - **Attendance Insights & Target Planner**: Low-attendance alert (<75%) and interactive target calculator showing how many consecutive classes are needed to reach a target percentage (e.g., 75%, 80%, 85%, 90%, 100%) when mathematically achievable.
  - **Attendance History & Monthly Stats**: Filterable date-wise log with remarks and monthly breakdown.

---

## Attendance Calculation Rule

- **Formula**: `Attendance Percentage = ((Present + Late) / Total Conducted Classes) × 100`
- **Late Policy**: `Late` records count as attended in percentage calculations consistently across all dashboards, reports, and backend services.
- **Duplicate Prevention**: Enforced using the logical key `studentId + classId + dateKey` (`YYYY-MM-DD`).

---

## Technology Stack

- **Frontend (`client/`)**: React 18, Vite, Tailwind CSS, React Router DOM v6, Axios, Recharts, Lucide React, React Context API.
- **Backend (`server/`)**: Node.js, Express.js, Helmet, CORS, JSON Web Tokens (`jsonwebtoken`), centralized error handling, `node:test` + `supertest`.
- **Storage**: Browser `localStorage` (`client/src/services/storageService.js`) and in-memory mock repository (`server/repositories/memoryStore.js`).

---

## Project Architecture

```text
Attendance-Management-System/
├── package.json
├── README.md
├── client/
│   └── src/
│       ├── components/         # Reusable UI (Modal, ConfirmDialog, StatCard, StatusBadge, etc.)
│       ├── context/            # AuthContext, ToastContext
│       ├── data/mockData.js    # 3 departments, 5 teachers, 6 classes, 30 students, 32 weekdays of attendance
│       ├── layouts/            # Collapsible desktop sidebar + mobile drawer (DashboardLayout)
│       ├── pages/
│       │   ├── LoginPage.jsx
│       │   ├── admin/          # AdminDashboard, StudentsPage, TeachersPage, DepartmentsPage, ClassesPage, UsersPage
│       │   ├── teacher/        # TeacherDashboard, MarkAttendancePage, TeacherClassesPage, TeacherStudentsPage
│       │   ├── student/        # StudentDashboard, MyAttendancePage, AttendanceHistoryPage, MonthlyStatsPage
│       │   └── shared/         # AttendanceOverviewPage, ReportsPage
│       └── services/
│           ├── storageService.js   # Centralized localStorage abstraction
│           ├── dataService.js      # Centralized business logic & mock API handler
│           └── api.js              # Switchable localStorage / Express API client
└── server/
    ├── app.js
    ├── server.js
    ├── controllers/            # Modular Express route handlers
    ├── data/mockData.js        # Initial Indian college sample dataset
    ├── middleware/             # protect, authorize, errorHandler
    ├── repositories/           # memoryStore.js (replaceable with Mongoose/MongoDB later)
    ├── routes/                 # REST endpoints (/api/auth, /api/dashboard, /api/students, etc.)
    ├── services/               # attendanceService.js (stats, breakdowns, CSV formatting)
    ├── tests/api.test.js       # Automated API tests (node:test + supertest)
    └── utils/                  # AppError, asyncHandler, dateUtils, jwt
```

---

## Installation & Running Locally

### Prerequisites
- **Node.js** v18+ and **npm**

### 1. Install Dependencies
From the repository root:
```bash
npm run install:all
```

### 2. Start the Backend Server (Express Mock API)
```bash
npm run dev:server
```
Runs on `http://localhost:5000` with zero database setup required.

### 3. Start the Frontend (Vite + React)
In a separate terminal:
```bash
npm run dev:client
```
Open `http://localhost:5173` in your browser.

### 4. Run Backend Tests & Frontend Production Build
```bash
npm run test:server
npm run build:client
```

---

## Demo Login Credentials

| Role | Email | Password |
| :--- | :--- | :--- |
| **Admin** | `admin@campus.edu` | `Admin@123` |
| **Teacher** | `teacher@campus.edu` | `Teacher@123` |
| **Student** | `student@campus.edu` | `Student@123` |

> **Note:** These are demonstration credentials only. `localStorage`-based persistence and demo authentication are intended for evaluation and UI/UX testing, not production security.

---

## Mock Data & `localStorage` Persistence

- On first load, `storageService.js` seeds `localStorage` (`ams_dataset_v1`) with **3 departments** (CSE, ECE, IT), **5 teachers**, **6 classes**, **30 students** (with realistic Indian college names and register numbers), and **32 weekdays of attendance records** (960 records).
- All CRUD operations and attendance updates persist across page reloads in `localStorage`.
- Click **Reset Demo Data** in the sidebar to restore the initial dataset anytime.
- To connect the frontend to the Express server instead of `localStorage`, set `VITE_API_MODE=server` in `client/.env`.

---

## Current Limitations & Future MongoDB Integration Plan

### Current Limitations
- Data is stored in browser `localStorage` (per-browser) or server in-memory store (resets when the Node process restarts).
- Demo authentication uses plaintext comparison in mock data rather than salted password hashing and production cookie/JWT rotation.

### Future MongoDB Integration Plan
1. Install `mongoose` in `server/` and configure `MONGO_URI` in `server/.env`.
2. Replace `server/repositories/memoryStore.js` with Mongoose schemas (`User`, `Department`, `Teacher`, `Class`, `Student`, `Attendance` with compound unique index `{ student: 1, classId: 1, dateKey: 1 }`).
3. Enable `bcryptjs` password hashing and production JWT secret enforcement.
4. Set `VITE_API_MODE=server` on the client so `api.js` routes all requests to the persistent Express + MongoDB REST API without rewriting UI components.
