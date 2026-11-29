# Attendance Management System (MERN Stack)

A full-stack, role-based **Attendance Management System** built with **MongoDB, Express.js, React.js (Vite + Tailwind CSS), and Node.js**. Designed for colleges and educational institutions, it replaces manual paper registers with a centralized digital platform featuring JWT authentication, role-based access control, duplicate-attendance prevention, analytics dashboards, and CSV report generation.

---

## Main Objectives

- Digitize student attendance tracking across departments and classes.
- Enforce strict role-based separation between **Admins**, **Teachers**, and **Students**.
- Prevent duplicate attendance records for the same student, class, and date while allowing authorized corrections.
- Provide actionable analytics (daily stats, monthly trends, class-wise comparisons) and exportable CSV reports.

---

## Features

- **JWT Authentication & Session Invalidation**: Secure login with `bcryptjs` password hashing, token-version invalidation on logout, and protected frontend/backend routes.
- **Role-Based Access Control (RBAC)**:
  - **Admin**: Overall analytics dashboard, full CRUD for Students, Teachers, Departments, Classes, User Accounts, class student assignment, attendance overview & corrections, and CSV reports.
  - **Teacher**: Personal faculty dashboard, assigned classes & enrolled student rosters, daily bulk attendance marking (`Present`, `Absent`, `Late`) with remarks, duplicate prevention, authorized edits, attendance history, and class-scoped reports.
  - **Student**: Personal dashboard with attendance percentage, present/absent/late counts, date-wise attendance log, filterable attendance history, and monthly statistics charts (strictly scoped to their own data).
- **Analytics & Data Visualization**: Interactive charts built with **Recharts** (monthly attendance trends, class-wise comparison bar charts, and student status distribution).
- **Reporting & CSV Export**: Filter records by date range, department, class, student, or status and export clean CSV reports.
- **SaaS-Style Responsive UI**: Collapsible mobile drawer & desktop sidebar navigation, toast notifications, loading spinners, empty states, and confirmation modals for destructive actions.

---

## User Roles

| Role | Capabilities |
| :--- | :--- |
| **Admin** | Manage departments, teachers, classes, students, and user accounts; assign students to classes; view/edit attendance; view institution analytics; export CSV reports. |
| **Teacher** | View assigned classes and enrolled students; mark daily attendance (`Present`, `Absent`, `Late`); correct existing records for assigned classes; view history & class reports. |
| **Student** | View personal attendance percentage, present/absent/late counts, date-wise attendance records, and monthly statistics (cannot access other students' records). |

---

## Technology Stack

### Frontend (`client/`)
- **React 18** + **Vite**
- **Tailwind CSS**
- **React Router DOM v6**
- **Axios** (with JWT interceptor)
- **Recharts** (charts & analytics)
- **Lucide React** (icons)

### Backend (`server/`)
- **Node.js** + **Express.js**
- **MongoDB** + **Mongoose ODM**
- **JSON Web Tokens (`jsonwebtoken`)**
- **Password Hashing (`bcryptjs`)**
- **Security & Middleware**: `helmet`, `cors`, `dotenv`, centralized error handling
- **Automated Testing**: Node built-in test runner (`node:test`) + `supertest`

---

## Architecture

- **Client (`client/`)**: Single-page React application organized into `layouts/`, `context/` (`AuthContext`, `ToastContext`), `components/` (`ProtectedRoute`, `StatCard`, `Modal`, `ConfirmDialog`, `StatusBadge`, `EmptyState`, `LoadingSpinner`), `pages/` (`admin/`, `teacher/`, `student/`, `shared/`), and `services/` (`api.js`).
- **Server (`server/`)**: Modular REST API layered into `routes/`, `controllers/`, `services/` (`attendanceService.js`), `models/` (`User`, `Department`, `Teacher`, `Class`, `Student`, `Attendance`), `middleware/` (`authMiddleware`, `errorMiddleware`), and `utils/` (`jwt`, `dateUtils`, `seed`, `AppError`, `asyncHandler`).
- **Database Integrity**: Compound unique index `{ student: 1, classId: 1, dateKey: 1 }` in `Attendance` prevents duplicate entries at both the service and database levels.

---

## Folder Structure

```text
Attendance-Management-System/
├── .gitignore
├── package.json
├── README.md
├── client/
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   ├── postcss.config.js
│   ├── tailwind.config.js
│   ├── vite.config.js
│   └── src/
│       ├── App.jsx
│       ├── index.css
│       ├── main.jsx
│       ├── components/
│       ├── context/
│       ├── layouts/
│       ├── pages/
│       │   ├── LoginPage.jsx
│       │   ├── admin/
│       │   ├── shared/
│       │   ├── student/
│       │   └── teacher/
│       └── services/
└── server/
    ├── .env.example
    ├── app.js
    ├── package.json
    ├── server.js
    ├── config/
    │   └── db.js
    ├── controllers/
    ├── middleware/
    ├── models/
    ├── routes/
    ├── services/
    ├── tests/
    │   └── api.test.js
    └── utils/
        └── seed.js
```

---

## Installation Instructions

1. **Clone the repository**
   ```bash
   git clone https://github.com/abivignesh701/Attendance-Management-System.git
   cd Attendance-Management-System
   ```

2. **Install dependencies for both backend and frontend**
   ```bash
   npm run install:all
   ```
   *(Or run `npm install` inside `server/` and `client/` separately.)*

---

## Environment Configuration

Never commit `.env` files to version control. Copy the provided templates:

### Backend (`server/.env`)
Copy `server/.env.example` to `server/.env`:
```env
PORT=5000
MONGO_URI=mongodb://localhost:27017/attendance_management
JWT_SECRET=replace_with_a_strong_random_secret_key_at_least_32_chars
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
```

### Frontend (`client/.env`)
Copy `client/.env.example` to `client/.env`:
```env
VITE_API_URL=http://localhost:5000/api
```

---

## MongoDB Setup

### Option A: Local MongoDB
1. Install and start MongoDB Community Server locally on port `27017`.
2. Keep `MONGO_URI=mongodb://localhost:27017/attendance_management` in `server/.env`.

### Option B: MongoDB Atlas (Cloud)
1. Create a free cluster on [MongoDB Atlas](https://www.mongodb.com/atlas).
2. Create a database user and allow your IP address in Network Access.
3. Copy your SRV connection string into `server/.env`:
   ```env
   MONGO_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/attendance_management?retryWrites=true&w=majority
   ```

### Seed Sample Data (Optional)
Populate departments, classes, teachers, students, and sample attendance records:
```bash
npm run seed
```

---

## How to Run Frontend and Backend

1. **Start the Backend API** (default port `5000`):
   ```bash
   npm run dev:server
   ```

2. **Start the Frontend Dev Server** (default port `5173`):
   ```bash
   npm run dev:client
   ```

3. **Run Backend Automated Tests**:
   ```bash
   npm run test:server
   ```

4. **Build Frontend for Production**:
   ```bash
   npm run build:client
   ```

---

## API Documentation

### Authentication (`/api/auth`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/login` | Public | Authenticate user and receive JWT |
| `POST` | `/api/auth/register` | Admin | Register a new user account |
| `GET` | `/api/auth/me` | Authenticated | Get current user and linked profile |
| `POST` | `/api/auth/logout` | Authenticated | Invalidate current JWT session |

### Users (`/api/users`) — Admin Only
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/users` | List user accounts (filterable by `role`, `search`) |
| `PUT` | `/api/users/:id` | Update role, active status, or password |
| `DELETE` | `/api/users/:id` | Delete user account and linked profile |

### Departments (`/api/departments`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/departments` | Authenticated | List departments with counts |
| `POST` | `/api/departments` | Admin | Create department |
| `PUT` | `/api/departments/:id` | Admin | Update department |
| `DELETE` | `/api/departments/:id` | Admin | Delete department |

### Teachers (`/api/teachers`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/teachers` | Admin, Teacher | List teachers and assigned classes |
| `POST` | `/api/teachers` | Admin | Create teacher + linked user account |
| `PUT` | `/api/teachers/:id` | Admin | Update teacher details |
| `DELETE` | `/api/teachers/:id` | Admin | Delete teacher |

### Classes (`/api/classes`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/classes` | Authenticated | List classes (scoped for Teacher/Student) |
| `POST` | `/api/classes` | Admin | Create class |
| `PUT` | `/api/classes/:id` | Admin | Update class |
| `DELETE` | `/api/classes/:id` | Admin | Delete class |
| `PUT` | `/api/classes/:id/assign-students` | Admin | Bulk-assign students to a class |

### Students (`/api/students`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/students` | Authenticated | List students (role-scoped, searchable, paginated) |
| `GET` | `/api/students/:id` | Authenticated | Get student details (role-scoped) |
| `POST` | `/api/students` | Admin | Create student + linked user account |
| `PUT` | `/api/students/:id` | Admin | Update student |
| `DELETE` | `/api/students/:id` | Admin | Delete student & attendance records |
| `PUT` | `/api/students/:id/assign-class` | Admin | Assign student to a class |

### Attendance & Reports (`/api/attendance`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/attendance` | Admin, Teacher | Mark single or bulk attendance (blocks duplicates) |
| `PUT` | `/api/attendance/:id` | Admin, Teacher | Update attendance status or remarks |
| `GET` | `/api/attendance` | Authenticated | List attendance with filters & pagination (role-scoped) |
| `GET` | `/api/attendance/student/:studentId` | Authenticated | Student attendance history, percentage & monthly summary |
| `GET` | `/api/attendance/reports` | Authenticated | Aggregated report JSON or CSV (`?format=csv`) |

### Dashboards (`/api/dashboard`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/dashboard/admin` | Admin | Institution KPIs, monthly trends & class comparison |
| `GET` | `/api/dashboard/teacher` | Teacher | Assigned classes, student counts & class percentages |
| `GET` | `/api/dashboard/student` | Student | Personal attendance stats, monthly summary & recent logs |

---

## Demo Credentials (Seeded Data)

After running `npm run seed`, the following accounts are available for local evaluation:

| Role | Email | Password |
| :--- | :--- | :--- |
| **Admin** | `admin@campus.edu` | `Password@123` |
| **Teacher** | `teacher@campus.edu` | `Password@123` |
| **Student** | `student@campus.edu` | `Password@123` |

> **Security Notice**: Change or remove seeded demo passwords before deploying to any public or production environment.

---

## Future Improvements

- Automated low-attendance email/push alerts when a student falls below 75%.
- Timetable/period-wise attendance sessions per day.
- QR code or geofenced classroom check-in option.
- PDF report export alongside CSV.

---

## License

This project is open-source and available under the [MIT License](https://opensource.org/licenses/MIT).
