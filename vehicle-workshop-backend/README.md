# Vehicle Workshop Backend API

Backend server for the Vehicle Workshop mobile app - A real-time platform connecting customers with mechanics for vehicle repairs.

## 📋 Features

- ✅ **User Authentication** - JWT-based auth for customers, mechanics, and admins
- ✅ **Real-time Bidding** - Socket.io for instant bid notifications
- ✅ **Appointment Management** - Schedule and track appointments
- ✅ **AI Chat Integration** - Ready for trained model integration
- ✅ **Admin Dashboard** - Manage users, complaints, and system logs
- ✅ **Role-based Access Control** - Different permissions for different roles

---

## 🚀 Quick Start

### Prerequisites
- Node.js (v16+)
- PostgreSQL (v12+)
- npm or yarn

### 1. Setup PostgreSQL Database

```bash
# Create database
createdb vehicle_workshop

# Run schema
psql -U postgres -d vehicle_workshop -f schema.sql
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Setup Environment Variables

```bash
# Copy example env file
cp .env.example .env

# Edit .env with your values
```

**.env file should contain:**
```
DB_HOST=localhost
DB_PORT=5432
DB_NAME=vehicle_workshop
DB_USER=postgres
DB_PASSWORD=your_password
JWT_SECRET=your_super_secret_key
PORT=5000
NODE_ENV=development
```

### 4. Start Server

```bash
# Production
npm start

# Development (with auto-reload)
npm run dev
```

Server will run on `http://localhost:5000`

---

## 📡 API Endpoints

### Authentication
```
POST   /api/auth/signup          - Register new user
POST   /api/auth/login           - Login user
GET    /api/auth/profile         - Get profile
PUT    /api/auth/profile         - Update profile
```

### Requests (Issues)
```
POST   /api/requests             - Create new request (customer)
GET    /api/requests             - Get all open requests
GET    /api/requests/my-requests - Get customer's requests
GET    /api/requests/:id         - Get request with bids
DELETE /api/requests/:id         - Delete request
```

### Bids
```
POST   /api/bids                 - Submit bid (mechanic)
GET    /api/bids/request/:id     - Get bids for request
GET    /api/bids/mechanic/my-bids - Get mechanic's bids
PUT    /api/bids/:id             - Update bid
POST   /api/bids/:id/accept      - Accept bid (customer)
POST   /api/bids/:id/reject      - Reject bid (customer)
DELETE /api/bids/:id             - Delete bid
```

### Appointments
```
POST   /api/appointments         - Create appointment
GET    /api/appointments         - Get all (admin only)
GET    /api/appointments/customer - Customer appointments
GET    /api/appointments/mechanic - Mechanic appointments
PUT    /api/appointments/:id     - Update appointment
DELETE /api/appointments/:id     - Delete appointment
```

### Chat / AI
```
POST   /api/chat/send            - Send message to AI
GET    /api/chat/history         - Get chat history
GET    /api/chat                 - Get all chats (admin)
```

### Admin
```
GET    /api/admin/users          - List all users
GET    /api/admin/users/:role    - Get users by role
DELETE /api/admin/users/:id      - Delete user
GET    /api/admin/complaints     - View complaints
PUT    /api/admin/complaints/:id - Update complaint status
```

---

## 🔌 Socket.io Real-time Events

### Emit (Frontend → Backend)
```javascript
socket.emit('joinRoom', userId, role);           // Join notification room
socket.emit('newRequest', requestData);          // Broadcast new request
socket.emit('newBid', bidData);                  // Broadcast new bid
socket.emit('bidAccepted', bidData);             // Notify bid acceptance
socket.emit('chatMessage', messageData);         // Send chat message
```

### Listen (Backend → Frontend)
```javascript
socket.on('requestNotification', data);          // New request available
socket.on('bidNotification', data);              // New bid on your request
socket.on('bidAcceptedNotification', data);      // Your bid accepted
socket.on('newChatMessage', data);               // New chat message
socket.on('aiResponseReceived', data);           // AI response received
```

---

## 🔑 Authentication

All protected endpoints require a Bearer token:

```
Authorization: Bearer <jwt_token>
```

Token obtained from `/api/auth/login` endpoint.

---

## 👤 User Roles & Permissions

### Customer
- ✅ Post vehicle issues
- ✅ View available mechanics
- ✅ Accept/Reject bids
- ✅ Schedule appointments
- ✅ Chat with AI assistant

### Mechanic
- ✅ View open requests
- ✅ Submit bids
- ✅ Update bid status
- ✅ Manage appointments

### Admin
- ✅ Manage all users (create, delete)
- ✅ View all complaints
- ✅ View system logs
- ✅ Access admin settings

---

## 🤖 AI Model Integration

The chat endpoint is ready for your trained model. Currently returns placeholder responses.

**To integrate your model:**

1. Update `chatController.js` in the `send` method
2. Call your model API instead of placeholder
3. Example:
```javascript
const aiResponse = await axios.post(config.aiModel.url, {
  message: message,
  apiKey: config.aiModel.apiKey
});
```

---

## 📂 Project Structure

```
backend/
├── config/              # Configuration files
│   ├── database.js      # PostgreSQL connection
│   ├── env.js          # Environment variables
│   └── socketConfig.js  # Socket.io setup
├── models/             # Database models
│   ├── User.js
│   ├── Request.js
│   ├── Bid.js
│   ├── Appointment.js
│   ├── Chat.js
│   └── Complaint.js
├── controllers/        # Business logic
│   ├── authController.js
│   ├── requestController.js
│   ├── bidController.js
│   ├── appointmentController.js
│   ├── chatController.js
│   └── adminController.js
├── routes/            # API endpoints
│   ├── auth.js
│   ├── requests.js
│   ├── bids.js
│   ├── appointments.js
│   ├── chat.js
│   └── admin.js
├── middleware/        # Custom middleware
│   ├── auth.js        # JWT verification
│   ├── role.js        # Role-based access
│   └── errorHandler.js
├── sockets/          # Socket.io handlers
│   ├── requestSocket.js
│   ├── bidSocket.js
│   └── chatSocket.js
├── schema.sql        # Database tables
├── server.js         # Main server file
├── package.json
├── .env.example
└── README.md
```

---

## 🧪 Testing the API

### Example: Create User & Login

```bash
# Signup
curl -X POST http://localhost:5000/api/auth/signup \
  -H "Content-Type: application/json" \
  -d '{
    "email":"test@test.com",
    "password":"password123",
    "name":"Test User",
    "role":"customer",
    "phone":"1234567890",
    "city":"Lahore"
  }'

# Login
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email":"test@test.com",
    "password":"password123"
  }'
```

---

## 📝 What You Need to Provide

To complete the backend, you need to provide:

1. **Trained AI Model**
   - API endpoint (URL)
   - API authentication key
   - Expected input/output format

2. **Optional Cloudinary Setup**
   - API key for image uploads
   - Already integrated in `utils/cloudinary.js`

3. **Production Credentials**
   - Database details
   - JWT secret key
   - Environment variables for deployed server

---

## 🚢 Deployment

### Deploy to Railway.app or Render.com

1. Push code to GitHub
2. Connect repository to Railway/Render
3. Set environment variables in dashboard
4. Deploy!

---

## 📞 Support

For issues or questions about the backend, please check:
- Database connection in `/config/database.js`
- Environment variables setup
- Socket.io port conflicts

---

**Ready to connect your trained AI model!** 🤖
