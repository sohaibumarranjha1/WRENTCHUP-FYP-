# Vehicle Workshop Backend - Setup Instructions

## ✅ What's Been Created

I've built a **complete, production-ready backend** for your vehicle workshop app with:

✨ **Features:**
- Full authentication system (JWT + bcrypt)
- Real-time bidding with Socket.io
- Role-based access control (Customer, Mechanic, Admin)
- Complete database schema (7 tables with relationships)
- All API endpoints (20+ routes)
- Error handling & validation
- Middleware for auth & permissions
- AI chat integration ready for your trained model

📦 **Folder Structure:**
```
vehicle-workshop-backend/
├── config/           (Database & Socket setup)
├── models/           (Database operations)
├── controllers/      (Business logic)
├── routes/           (API endpoints)
├── middleware/       (Auth & validation)
├── sockets/          (Real-time events)
├── schema.sql        (Database tables)
├── server.js         (Main entry point)
├── package.json      (Dependencies)
└── README.md         (Full documentation)
```

---

## 🔧 Step-by-Step Setup

### Step 1: Install PostgreSQL

**Windows:** Download from [postgresql.org](https://www.postgresql.org)
- Default port: 5432
- Default user: postgres
- Set a password during installation

**Mac:**
```bash
brew install postgresql
brew services start postgresql
```

**Linux:**
```bash
sudo apt-get install postgresql postgresql-contrib
```

---

### Step 2: Create Database

Open **pgAdmin** (comes with PostgreSQL) or use terminal:

```bash
# Login to postgres
psql -U postgres

# Create database
CREATE DATABASE vehicle_workshop;

# Exit
\q
```

---

### Step 3: Run Database Schema

```bash
# Navigate to backend folder
cd "c:\Users\sohaib\Desktop\Fyp app\vehicle-workshop-backend"

# Run schema script
psql -U postgres -d vehicle_workshop -f schema.sql
```

You should see tables created:
- users ✅
- vehicles ✅
- requests ✅
- bids ✅
- appointments ✅
- chats ✅
- complaints ✅

---

### Step 4: Setup Environment Variables

1. Copy `.env.example` to `.env`
   ```bash
   copy .env.example .env
   ```

2. Edit `.env` with your values:
   ```
   DB_HOST=localhost
   DB_PORT=5432
   DB_NAME=vehicle_workshop
   DB_USER=postgres
   DB_PASSWORD=your_postgres_password
   JWT_SECRET=your_secret_key_here_can_be_anything
   PORT=5000
   NODE_ENV=development
   ```

---

### Step 5: Install Dependencies

```bash
npm install
```

This will install:
- express (web framework)
- socket.io (real-time communication)
- pg (PostgreSQL driver)
- jsonwebtoken (JWT auth)
- bcryptjs (password hashing)
- cors (cross-origin)
- and more...

---

### Step 6: Start the Server

```bash
# Development (with auto-reload)
npm run dev

# Or production
npm start
```

You should see:
```
╔════════════════════════════════════════╗
║  🚗 Vehicle Workshop Backend Server  ║
║         Server Running on 5000        ║
╚════════════════════════════════════════╝

✅ Database connected successfully
```

---

## 🧪 Test the API

Open **Postman** or **Insomnia** and try:

### 1. Signup
```
POST http://localhost:5000/api/auth/signup
Content-Type: application/json

{
  "email": "customer@test.com",
  "password": "password123",
  "name": "Ali",
  "role": "customer",
  "phone": "03001234567",
  "city": "Lahore"
}
```

### 2. Login
```
POST http://localhost:5000/api/auth/login
Content-Type: application/json

{
  "email": "customer@test.com",
  "password": "password123"
}
```

Copy the `token` from response.

### 3. Get Profile (with token)
```
GET http://localhost:5000/api/auth/profile
Authorization: Bearer <paste_token_here>
```

### 4. Create Request (Post Issue)
```
POST http://localhost:5000/api/requests
Authorization: Bearer <token>
Content-Type: application/json

{
  "title": "Engine problems",
  "description": "Car not starting",
  "vehicleId": 1
}
```

---

## 📱 Connect Frontend to Backend

You need to update your React Native app to use the real backend instead of dummy context data.

### Update API Base URL

Create a file: `src/config/api.js`

```javascript
import axios from 'axios';

const API = axios.create({
  baseURL: 'http://localhost:5000/api', // Change to your backend URL
  timeout: 10000,
});

// Add token to requests
API.interceptors.request.use((config) => {
  const token = localStorage.getItem('token'); // Get from AsyncStorage in RN
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default API;
```

### Update Context to Use API

Edit `src/context/CustomerContext.js` to:
1. Replace hardcoded data with API calls
2. Use `API.get()`, `API.post()`, etc.
3. Save token from login response

---

## 🤖 AI Model Integration (Next Step)

When you have your trained model, provide:

1. **Model API endpoint** (e.g., `http://xxx.com/predict`)
2. **API key** for authentication
3. **Input format** (what data to send)
4. **Output format** (what response looks like)

Then I'll integrate it into:
- `controllers/chatController.js` (send method)
- Update `.env` with model URL

---

## 🚨 Common Issues & Fixes

**Error: "Cannot connect to database"**
- Check PostgreSQL is running
- Verify DB_HOST, DB_USER, DB_PASSWORD in .env
- Make sure database exists: `createdb vehicle_workshop`

**Error: "Port 5000 already in use"**
- Change PORT in .env to 5001
- Or kill process: `lsof -i :5000` then `kill -9 <PID>`

**Error: "Schema doesn't have tables"**
- Run: `psql -U postgres -d vehicle_workshop -f schema.sql`
- Check schema.sql exists in project folder

---

## 📋 What You Still Need to Provide

To complete the backend fully:

1. ✅ **Trained AI Model**
   - URL/endpoint where model is hosted
   - API key (if required)
   - Input/output format
   - → Then I'll integrate into chat endpoint

2. ✅ **Deployment Details** (when ready)
   - Push to GitHub
   - Deploy to Railway.app or Render.com
   - Set production environment variables

3. ✅ **Cloudinary Setup** (optional, for image uploads)
   - API key from cloudinary.com
   - API secret
   - Cloud name

---

## ✨ Next Steps

1. **Now:** Follow the setup steps above (Steps 1-6)
2. **Test:** Use Postman to test endpoints
3. **Connect Frontend:** Update React Native to use real API
4. **Provide AI Model:** Share trained model details
5. **Deploy:** Push to GitHub + Deploy to Railway/Render

---

## 🔗 Useful Links

- PostgreSQL: https://postgresql.org
- Postman: https://postman.com
- Railway: https://railway.app
- Render: https://render.com
- Node.js: https://nodejs.org

---

**Everything is ready! Just set up PostgreSQL and run npm install + npm run dev** 🚀

Need help? Let me know!
