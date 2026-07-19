## 🧪 API Testing Quick Reference

Use Postman, Insomnia, or cURL to test these endpoints.

**Base URL:** `http://localhost:5000/api`

---

## 🔐 Authentication Endpoints

### 1. Sign Up (Create Account)
```
POST /auth/signup
Content-Type: application/json

{
  "email": "customer@test.com",
  "password": "password123",
  "name": "Ali Ahmed",
  "role": "customer",     // or "mechanic", "admin"
  "phone": "03001234567",
  "city": "Lahore"
}

✅ Response:
{
  "message": "User created successfully",
  "user": { id, email, name, role, ... }
}
```

### 2. Login
```
POST /auth/login
Content-Type: application/json

{
  "email": "customer@test.com",
  "password": "password123"
}

✅ Response:
{
  "message": "Login successful",
  "token": "eyJhbGc...",  // Copy this token!
  "user": { id, email, name, role }
}
```

### 3. Get Profile
```
GET /auth/profile
Authorization: Bearer eyJhbGc...

✅ Response:
{
  "id": 1,
  "email": "customer@test.com",
  "name": "Ali Ahmed",
  "role": "customer",
  ...
}
```

### 4. Update Profile
```
PUT /auth/profile
Authorization: Bearer eyJhbGc...
Content-Type: application/json

{
  "name": "Ali Updated",
  "phone": "03009876543",
  "city": "Karachi"
}
```

---

## 📝 Request (Issue) Endpoints

### 1. Create Request (Post Issue)
```
POST /requests
Authorization: Bearer <token>
Content-Type: application/json

{
  "title": "Car engine problem",
  "description": "Engine is making weird noise when starting",
  "vehicleId": 1
}

✅ Response:
{
  "message": "Request created successfully",
  "request": {
    "id": 1,
    "customer_id": 1,
    "title": "Car engine problem",
    "status": "open",
    "created_at": "2024-01-20T..."
  }
}
```

### 2. Get All Open Requests (Visible to Mechanics)
```
GET /requests
Authorization: Bearer <token>

✅ Response:
[
  {
    "id": 1,
    "title": "Car engine problem",
    "customer_name": "Ali Ahmed",
    "status": "open",
    "created_at": "2024-01-20T..."
  },
  ...
]
```

### 3. Get Your Requests (Customer Only)
```
GET /requests/my-requests
Authorization: Bearer <customer_token>

✅ Response: Array of your requests
```

### 4. Get Request with Bids
```
GET /requests/1
Authorization: Bearer <token>

✅ Response:
{
  "id": 1,
  "title": "Car engine problem",
  "description": "Engine is making...",
  "bids": [
    {
      "id": 1,
      "mechanic_id": 2,
      "mechanic_name": "Hassan",
      "amount": 5000,
      "status": "pending"
    }
  ]
}
```

### 5. Delete Request
```
DELETE /requests/1
Authorization: Bearer <token>
```

---

## 💰 Bid Endpoints

### 1. Submit Bid (Mechanic Only)
```
POST /bids
Authorization: Bearer <mechanic_token>
Content-Type: application/json

{
  "requestId": 1,
  "amount": 5000,
  "description": "I can fix it with new alternator"
}

✅ Response:
{
  "message": "Bid submitted successfully",
  "bid": {
    "id": 1,
    "request_id": 1,
    "mechanic_id": 2,
    "amount": 5000,
    "status": "pending"
  }
}
```

### 2. Get Bids for a Request
```
GET /bids/request/1
Authorization: Bearer <token>

✅ Response: Array of all bids for this request
```

### 3. Get My Bids (Mechanic Only)
```
GET /bids/mechanic/my-bids
Authorization: Bearer <mechanic_token>

✅ Response: Array of all your bids
```

### 4. Update Bid
```
PUT /bids/1
Authorization: Bearer <mechanic_token>
Content-Type: application/json

{
  "amount": 4500,
  "description": "Updated price"
}
```

### 5. Accept Bid (Customer Only)
```
POST /bids/1/accept
Authorization: Bearer <customer_token>

✅ Mechanic gets notified via Socket.io!
```

### 6. Reject Bid
```
POST /bids/1/reject
Authorization: Bearer <customer_token>
```

### 7. Delete Bid
```
DELETE /bids/1
Authorization: Bearer <mechanic_token>
```

---

## 📅 Appointment Endpoints

### 1. Create Appointment
```
POST /appointments
Authorization: Bearer <customer_token>
Content-Type: application/json

{
  "mechanicId": 2,
  "requestId": 1,
  "appointmentDate": "2024-01-25T14:00:00"
}

✅ Response:
{
  "message": "Appointment created",
  "appointment": {
    "id": 1,
    "customer_id": 1,
    "mechanic_id": 2,
    "appointment_date": "2024-01-25T14:00:00",
    "status": "scheduled"
  }
}
```

### 2. Get All Appointments (Admin Only)
```
GET /appointments
Authorization: Bearer <admin_token>
```

### 3. Get Customer's Appointments
```
GET /appointments/customer
Authorization: Bearer <customer_token>
```

### 4. Get Mechanic's Appointments
```
GET /appointments/mechanic
Authorization: Bearer <mechanic_token>
```

### 5. Update Appointment
```
PUT /appointments/1
Authorization: Bearer <token>
Content-Type: application/json

{
  "appointmentDate": "2024-01-26T10:00:00",
  "status": "completed"
}
```

### 6. Delete Appointment
```
DELETE /appointments/1
Authorization: Bearer <token>
```

---

## 💬 Chat / AI Endpoints

### 1. Send Message to AI
```
POST /chat/send
Authorization: Bearer <token>
Content-Type: application/json

{
  "message": "What should I do if my car won't start?"
}

✅ Response:
{
  "message": "Chat saved",
  "chat": {
    "id": 1,
    "user_id": 1,
    "message": "What should I do...",
    "response": "AI Response: ... (placeholder)",
    "created_at": "2024-01-20T..."
  }
}
```

### 2. Get Chat History
```
GET /chat/history
Authorization: Bearer <token>

✅ Response: Array of all your chat messages
```

### 3. Get All Chats (Admin Only)
```
GET /chat
Authorization: Bearer <admin_token>
```

---

## 👨‍💼 Admin Endpoints

### 1. Get All Users
```
GET /admin/users
Authorization: Bearer <admin_token>

✅ Response: Array of all users
```

### 2. Get Users by Role
```
GET /admin/users/mechanic
Authorization: Bearer <admin_token>

✅ Gets all mechanics (change "mechanic" to "customer", "admin", etc.)
```

### 3. Delete User
```
DELETE /admin/users/2
Authorization: Bearer <admin_token>

✅ Removes user from system
```

### 4. Get All Complaints
```
GET /admin/complaints
Authorization: Bearer <admin_token>
```

### 5. Update Complaint Status
```
PUT /admin/complaints/1
Authorization: Bearer <admin_token>
Content-Type: application/json

{
  "status": "resolved"  // or "open", "closed"
}
```

---

## 📋 Test Workflow

**Create a complete workflow to test the system:**

1. **Create Customer Account**
   ```bash
   POST /auth/signup
   role: "customer"
   Save: token_customer
   ```

2. **Create Mechanic Account**
   ```bash
   POST /auth/signup
   role: "mechanic"
   Save: token_mechanic
   ```

3. **Customer Posts Issue**
   ```bash
   POST /requests (with token_customer)
   Save: request_id (e.g., 1)
   ```

4. **Mechanic Views Request**
   ```bash
   GET /requests (with token_mechanic)
   Should see the customer's request
   ```

5. **Mechanic Submits Bid**
   ```bash
   POST /bids (with token_mechanic)
   request_id: 1
   Save: bid_id (e.g., 1)
   ```

6. **Customer Sees Bid**
   ```bash
   GET /requests/1 (with token_customer)
   Should see mechanic's bid in response
   ```

7. **Customer Accepts Bid**
   ```bash
   POST /bids/1/accept (with token_customer)
   ✅ Mechanic should get notification!
   ```

8. **Create Appointment**
   ```bash
   POST /appointments (with token_customer)
   mechanic_id: 2
   appointment_date: "2024-01-25T14:00:00"
   ```

9. **Send Chat Message**
   ```bash
   POST /chat/send (with token_customer)
   message: "How much would you charge for..."
   ```

---

## 🔑 Important Notes

- All protected endpoints require: `Authorization: Bearer <token>`
- Token expires after 7 days (configurable in .env)
- Roles determine what actions you can perform
- Socket.io sends real-time notifications
- Timestamps are in ISO 8601 format

---

## ❌ Common HTTP Status Codes

```
200 OK              - Success
201 Created         - Resource created
400 Bad Request     - Missing/invalid data
401 Unauthorized    - Invalid/missing token
403 Forbidden       - Insufficient permissions
404 Not Found       - Resource doesn't exist
500 Server Error    - Something went wrong
```

---

**Happy testing!** 🚀
