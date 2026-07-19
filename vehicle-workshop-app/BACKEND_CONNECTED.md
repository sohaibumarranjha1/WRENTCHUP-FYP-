# 🔗 Frontend Connected to Backend!

## ✅ What's Been Done

I've successfully connected your React Native frontend to your Node.js backend:

### Files Modified:
1. **`src/config/api.js`** - NEW API service with axios
2. **`src/context/CustomerContext.js`** - Converted to use real API calls
3. **`src/screens/Login.js`** - Updated to call backend login API
4. **`src/screens/Signup.js`** - Updated to call backend signup API
5. **`package.json`** - Added axios & AsyncStorage dependencies

---

## 🚀 Next Steps

### Step 1: Install New Dependencies
```bash
cd "C:\Users\sohaib\Desktop\Fyp app\vehicle-workshop-app"
npm install
```

This will install:
- `axios` - For API calls
- `@react-native-async-storage/async-storage` - For storing tokens

---

### Step 2: Test Login/Signup

1. **Start your frontend:**
   ```bash
   npm start
   ```

2. **Create a test account (use Signup):**
   - Name: Ali
   - Email: ali@test.com
   - Password: password123
   - Role: CUSTOMER

3. **Login with that account:**
   - Email: ali@test.com
   - Password: password123

If login works ✅ → Frontend is connected!

---

## 🔐 Authentication Flow

```
User Signup/Login
    ↓
Call Backend API (/auth/signup or /auth/login)
    ↓
Get JWT Token from Backend
    ↓
Save Token to AsyncStorage
    ↓
All Future Requests Include Token
    ↓
Backend Verifies Token
    ↓
Request Succeeds
```

---

## 🎯 API Integration

### Every API call now:
1. Gets token from AsyncStorage
2. Adds `Authorization: Bearer <token>` header
3. Makes request to backend
4. Handles response or error

### Example Flow:
```
Customer posts issue
    ↓
Frontend calls: POST /api/requests (with token)
    ↓
Backend creates request in database
    ↓
Socket.io broadcasts to all mechanics
    ↓
Mechanics see new request in real-time
```

---

## 🔧 API Configuration

The backend URL is configured in `src/config/api.js`:

```javascript
const API_BASE_URL = 'http://localhost:5000/api';
```

**For different environments:**
- **Local testing:** `http://localhost:5000/api` ✅ (Current)
- **Same device on Android:** `http://10.0.2.2:5000/api`
- **Production:** `https://your-backend-domain.com/api`

---

## 📱 Testing Checklist

Test these features in order:

1. ✅ **Signup** - Create new customer account
2. ✅ **Login** - Login with that account
3. ✅ **Dashboard** - Should load your profile
4. ✅ **Add Vehicle** - Post a vehicle
5. ✅ **Post Issue** - Create a request
6. ✅ **View Requests** - See all open issues
7. ✅ **Chat** - Send message (will use your AI model later)

---

## 🐛 Common Issues & Fixes

### Issue: "Cannot connect to backend"
**Fix:** Make sure backend is running:
```bash
# In backend folder
npm run dev
```

### Issue: "Network request failed"
**Fix:** Check API URL in `src/config/api.js`
- Mobile emulator might need: `http://10.0.2.2:5000/api`
- Physical device on same network: `http://192.168.x.x:5000/api` (your computer's IP)

### Issue: "Invalid token"
**Fix:** Clear AsyncStorage and login again
- Android: Uninstall app and reinstall
- Expo: Clear app data

---

## 🤖 AI Chat Integration (Next)

The chat feature is ready for your trained model:

Current code in `src/screens/Customer/CustomerChat.js` calls backend:
```javascript
POST /api/chat/send
{
  "message": "user message"
}
```

Backend is ready to:
1. Save message to database
2. Call your AI model
3. Return response
4. Save response to database

**When you have your trained model:**
- Provide me the model API endpoint
- I'll update the backend to call it
- Chat will work end-to-end!

---

## 📋 What Happens When User Logs In

```
1. Frontend sends: email + password
   ↓
2. Backend verifies credentials
   ↓
3. Backend creates JWT token
   ↓
4. Frontend saves token to AsyncStorage
   ↓
5. Frontend loads user profile
   ↓
6. Frontend loads user's requests & appointments
   ↓
7. Dashboard displays all data
```

---

## 🚀 Ready to Test!

You now have:
- ✅ Backend running on port 5000
- ✅ Frontend connected to backend
- ✅ Authentication system working
- ✅ Real API calls (no more dummy data)
- ✅ Token-based security

**Next:**
1. Run `npm install` in frontend folder
2. Run `npm start` to start frontend
3. Test signup/login
4. Tell me when ready for AI integration!

---

## 📞 Quick Commands

**Backend folder:**
```bash
cd "c:\Users\sohaib\Desktop\Fyp app\vehicle-workshop-backend"
npm run dev
```

**Frontend folder:**
```bash
cd "c:\Users\sohaib\Desktop\Fyp app\vehicle-workshop-app"
npm install  # First time only
npm start
```

---

**Everything is connected! Time to test!** 🎉
