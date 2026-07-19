# Wrentchup Full Technical Documentation and Teaching Guide

This document is written to help the project owner understand the entire Wrentchup system in simple, beginner-friendly language. It is meant for FYP viva preparation, technical presentation practice, and quick revision before a panel defense.

---

## 1. Project Overview

### What the project does

Wrentchup is a vehicle workshop support platform. It helps customers report car problems, get help from mechanics, receive quotations, schedule appointments, and ask questions through an AI assistant.

### Main purpose of the app

The main purpose is to connect vehicle owners with mechanics and workshop services in one system. The app also provides an AI assistant that understands vehicle issues and gives relevant diagnostic suggestions.

### User roles

- **Customer**: posts issues, views mechanics, chats with AI, uploads vehicle information, receives bids.
- **Mechanic**: views customer requests, submits bids, manages appointments.
- **Admin**: manages users, workshops, complaints, reviews, and system settings.

### Overall workflow

1. A customer opens the mobile app.
2. The customer logs in or signs up.
3. The customer posts a vehicle problem or chats with the AI.
4. The app sends the request to the backend.
5. The backend checks authentication and routes the request.
6. If it is an AI question, the backend forwards it to the Flask AI service.
7. The AI service searches the semantic knowledge base and returns the best answer.
8. If it is a normal workshop action, the backend stores or retrieves data from PostgreSQL.
9. The frontend shows the response to the user.

### Real-world use case

If a user says, “my car is not starting,” the system can suggest likely causes such as battery, starter motor, ignition switch, or fuel delivery issues. If the user posts a request, mechanics can see it and submit quotations.

---

## 2. Complete Project Structure

The project has three main parts:

- Frontend mobile app
- Main Node.js backend
- Separate Python AI service

### Main folder structure

```text
vehicle-workshop-app/
├── App.js
├── index.js
├── app.json
├── package.json
├── assets/
├── src/
│   ├── components/
│   ├── config/
│   ├── context/
│   ├── navigation/
│   ├── screens/
│   └── theme/
vehicle-workshop-backend/
├── server.js
├── package.json
├── schema.sql
├── config/
├── controllers/
├── middleware/
├── models/
├── routes/
├── sockets/
└── utils/
Wrentchup AI assitance/
├── backend.py
├── semantic_service.py
├── ChatbotAPI.js
├── ChatbotComponent.js
├── dataset.pkl
├── vehicle_index.faiss
├── vehicle_model.zip
└── requirements.txt
```

### Frontend files

#### `vehicle-workshop-app/App.js`
Main React Native app entry component.

#### `vehicle-workshop-app/index.js`
Registers the app entry point with Expo.

#### `vehicle-workshop-app/app.json`
Expo configuration file.

#### `vehicle-workshop-app/package.json`
Lists frontend dependencies and scripts.

#### `vehicle-workshop-app/src/config/api.js`
Creates the Axios API client used by the mobile app. It automatically attaches authentication tokens and selects the correct backend URL for web, Android, or local testing.

#### `vehicle-workshop-app/src/context/CustomerContext.js`
Stores customer-related state across screens.

#### `vehicle-workshop-app/src/navigation/AppNavigator.js`
Defines screen navigation for login, signup, customer, mechanic, and admin views.

#### `vehicle-workshop-app/src/screens/`
Contains all app screens such as login, signup, dashboard, chat, workshop list, requests, complaints, and admin pages.

#### `vehicle-workshop-app/src/components/`
Reusable UI components.

#### `vehicle-workshop-app/src/theme/`
Styling and theme settings.

### Backend files

#### `vehicle-workshop-backend/server.js`
Starts the Express server, registers middleware and routes, and initializes Socket.IO.

#### `vehicle-workshop-backend/scripts/dev.js`
Starts the Node backend and the Python AI service together during development.

#### `vehicle-workshop-backend/scripts/start-wrentchup.js`
Launches the Flask AI service with the correct Python environment and port.

#### `vehicle-workshop-backend/config/database.js`
Creates the PostgreSQL connection pool.

#### `vehicle-workshop-backend/config/env.js`
Loads environment variables such as database details, JWT secret, AI URL, and ports.

#### `vehicle-workshop-backend/controllers/`
Contains business logic for authentication, chat, requests, bids, appointments, admin actions, uploads, complaints, reviews, and vehicles.

#### `vehicle-workshop-backend/routes/`
Defines API endpoints and maps them to controllers.

#### `vehicle-workshop-backend/models/`
Contains raw SQL-based data access methods.

#### `vehicle-workshop-backend/middleware/`
Contains authentication and role-checking logic.

#### `vehicle-workshop-backend/sockets/`
Handles real-time events for requests, bids, and chat.

#### `vehicle-workshop-backend/schema.sql`
Defines the PostgreSQL tables and sample data.

### AI service files

#### `Wrentchup AI assitance/backend.py`
Flask API server that exposes chatbot endpoints.

#### `Wrentchup AI assitance/semantic_service.py`
Core AI engine that loads the dataset, model, and search index.

#### `Wrentchup AI assitance/ChatbotAPI.js`
JavaScript client for calling the AI-related backend APIs.

#### `Wrentchup AI assitance/ChatbotComponent.js`
Chat UI component used by the frontend.

#### `Wrentchup AI assitance/dataset.pkl`
Prepared knowledge-base dataset.

#### `Wrentchup AI assitance/vehicle_index.faiss`
Vector search index for semantic matching.

#### `Wrentchup AI assitance/vehicle_model.zip`
Trained MiniLM model bundle.

#### `Wrentchup AI assitance/requirements.txt`
Python dependencies for the AI service.

### Database-related files

- `schema.sql` defines tables.
- `config/database.js` connects to PostgreSQL.
- `models/*.js` run SQL queries.

### Configuration files

- `app.json`
- `package.json`
- `config/env.js`
- `config/database.js`
- `requirements.txt`
- `.env` files used during development

---

## 3. How the Backend Works

### How backend starts

The backend starts from `server.js`. When `npm run dev` is executed in the Node backend project, `scripts/dev.js` launches the Express server and also starts the Flask AI service.

### What happens when `npm run dev` is executed

1. The Node backend is started.
2. The AI service is started in Python.
3. The backend checks whether port 5000 is already in use.
4. If the backend is not running, it launches `server.js`.
5. It launches the Flask AI service using `backend.py`.

### Which files execute first

- For Node backend: `scripts/dev.js` -> `server.js`
- For AI service: `scripts/start-wrentchup.js` -> `Wrentchup AI assitance/backend.py`

### How Express server starts

`server.js` creates the Express app, adds CORS, JSON parsing, and URL-encoded parsing middleware, mounts route files, and starts the HTTP server.

### How Flask server starts

`backend.py` creates the Flask app, loads the semantic assistant, registers API routes, and starts listening on its port.

### How both work together

The Node backend handles the main application workflow. The Flask server handles AI inference only. The Node backend sends chatbot messages to Flask through HTTP and returns the response to the frontend.

### How backend APIs work

An API endpoint is a URL path that the frontend can call. For example, the frontend sends a message to the AI through the backend route `/api/ai/chat`.

### Request-response flow

```text
Frontend request -> Express route -> controller -> model / AI proxy -> JSON response
```

### Middleware explanation

Middleware is code that runs before the controller. It is used for authentication, role checking, and request processing.

### Routing explanation

Routes define which URL is connected to which controller function.

### Controllers explanation

Controllers contain the actual business logic, such as logging in users, saving requests, or forwarding AI chat messages.

### Semantic service meaning

Semantic service means the AI does not just search by exact words. It understands meaning and finds the closest matching answer.

### Why Flask is used

Flask is used because the AI service is small, independent, and easier to host separately from the Node backend.

### Why Express is used

Express is used because it is simple, flexible, and good for building APIs.

### Why the AI model is separated

The AI model is separated so that heavy AI processing does not slow down the main backend. It also makes the system easier to maintain.

---

## 4. Frontend to Backend Connection

The frontend is a React Native Expo app. It uses API helper files to communicate with the backend.

### How frontend connects to backend

- The app uses Axios in `src/config/api.js` for most requests.
- The chatbot uses a dedicated `ChatbotAPI` client.
- JWT tokens are automatically added to protected requests.

### Which API endpoints are called

- `/api/auth/login`
- `/api/auth/signup`
- `/api/requests`
- `/api/bids`
- `/api/appointments`
- `/api/ai/chat`
- `/api/uploads`
- `/api/admin/*`

### How fetch/axios is used

Axios is used for structured API communication. The chatbot client sends JSON requests and receives JSON responses.

### Which screens call which APIs

- Login screen -> authentication endpoints
- Signup screen -> registration endpoints
- Customer dashboard -> requests, chat, workshop data
- Customer chat screen -> AI chat endpoint
- Post issue screen -> request creation and image upload
- Admin screens -> user and complaint management

### Authentication flow

1. User logs in.
2. Backend returns a JWT token.
3. Frontend stores token in AsyncStorage.
4. Token is attached to later API calls.
5. Backend verifies the token on protected routes.

### Chat requests to AI model

1. User types a message.
2. Frontend sends the message to the backend AI route.
3. Backend forwards it to Flask.
4. Flask runs semantic search.
5. The response returns to the frontend.

### Request flow diagram

```text
User message
  |
  v
React Native screen
  |
  v
ChatbotAPI / Axios
  |
  v
Node backend
  |
  v
Flask AI service
  |
  v
Semantic search model
  |
  v
Response shown in UI
```

---

## 5. PostgreSQL Database

### How PostgreSQL is connected

The backend connects to PostgreSQL using the `pg` library and a connection pool in `config/database.js`.

### Which library connects PostgreSQL

The `pg` npm package.

### Which tables exist

- `users`
- `vehicles`
- `workshops`
- `requests`
- `bids`
- `appointments`
- `chats`
- `complaints`
- `request_images`

### What data is stored

- User account details
- Vehicle details
- Workshop details
- Posted issues
- Quotations from mechanics
- Scheduled appointments
- AI chat history
- Complaints
- Uploaded image URLs

### What data is not stored directly

- Large image files are not stored directly in PostgreSQL.
- Images are uploaded to Cloudinary, and only the URL is stored in the database.

### How to see all saved data

You can inspect data using SQL queries in PostgreSQL tools such as `psql`, pgAdmin, or another database viewer.

### How to inspect database manually

Examples:

```sql
SELECT * FROM users;
SELECT * FROM requests;
SELECT * FROM chats;
```

### How images are stored

Images are uploaded to Cloudinary through the backend upload controller. The database stores the returned secure URL.

### How user data is saved

User data is saved when signup and profile update APIs are called.

### How complaints/issues are saved

Requests and complaints are stored in their respective tables when users submit them from the app.

### How chats are saved

Chat messages are stored in the `chats` table with the sender and AI response.

### Migrations and schemas

`schema.sql` defines the initial schema. The project also uses `ensureTable` and `ALTER TABLE` logic inside some models to create missing columns or tables when needed.

### ORM or raw SQL

The project uses raw SQL queries instead of a full ORM. The model files directly call PostgreSQL with SQL statements.

---

## 6. AI Model Explanation

### Which AI model is used

The project uses the `all-MiniLM-L6-v2` sentence transformer model.

### Which framework is used

The AI service uses Python and Flask, with Sentence Transformers for embeddings.

### Why this model was selected

- It is lightweight.
- It is fast.
- It works well for semantic search.
- It is suitable for mobile-friendly applications.

### How training works

The model is not used like a chat-generating model. Instead, it is used to build embeddings for a pre-prepared dataset of vehicle questions and answers.

### What semantic search means

Semantic search means finding answers based on meaning, not just exact words.

### What embeddings are

Embeddings are numerical vectors that represent text meaning.

### What FAISS is

FAISS is a library that helps search through embeddings quickly.

### How context memory works

The assistant stores recent conversation history so short follow-up questions can be understood.

### How responses are generated

1. The user sends a question.
2. The text is normalized.
3. The query is converted into an embedding.
4. The model searches the dataset.
5. The best match is selected.
6. The response is enhanced with additional guidance.

### Dataset usage

`dataset.pkl` contains the knowledge base used for matching vehicle issues and responses.

### AI API flow

The AI API receives the message, processes it, and returns a JSON response that includes the answer, intent, confidence, and metadata.

### AI-related dependencies

- Flask
- Flask-CORS
- Sentence Transformers
- NumPy
- FAISS if available
- Python standard libraries

### AI-related files

- `backend.py`
- `semantic_service.py`
- `dataset.pkl`
- `vehicle_index.faiss`
- `vehicle_model.zip`

### Inference flow

```text
Input text -> normalization -> embedding -> vector search -> best response -> enhanced output
```

---

## 7. Flask Backend Explanation

### Why Flask exists

Flask exists to run the AI service separately from the Node backend.

### Which file starts Flask

`Wrentchup AI assitance/backend.py`

### Flask API routes

- `/health`
- `/api/chat/message`
- `/api/chat/batch`
- `/api/intents`
- `/api/cache/stats`
- `/api/cache/clear`
- `/api/similar-queries`
- `/api/test/sample-queries`
- `/api/docs`
- `/api/model/status`
- `/api/model/reload`

### How Flask communicates with Express

Express sends chat requests to Flask using HTTP. Flask returns JSON back to Express.

### Why AI runs separately

Because AI processing is a different concern from normal backend logic, and separating it keeps the system cleaner and easier to debug.

### How semantic retrieval works

Flask compares the user query to stored question embeddings and returns the closest answer.

### What `.venv` means

`.venv` is a Python virtual environment folder used to isolate Python packages.

### Why Python environment is used

Python is required for the AI service because the semantic model, embeddings, and search libraries are implemented in Python.

---

## 8. Dependencies and Libraries

### Frontend npm packages

- `react-native` -> builds mobile UI.
- `expo` -> development and build platform.
- `axios` -> API requests.
- `socket.io-client` -> real-time events.
- `@react-navigation/native` and stack navigator -> screen navigation.
- `@react-native-async-storage/async-storage` -> token storage.
- `react-native-paper` -> UI components.
- `expo-image-picker` -> image selection.
- `expo-location` -> location features.
- `expo-file-system` -> file handling.
- `react-native-maps` -> maps support.

### Backend npm packages

- `express` -> API server.
- `cors` -> cross-origin requests.
- `pg` -> PostgreSQL access.
- `jsonwebtoken` -> JWT authentication.
- `bcryptjs` -> password hashing.
- `axios` -> call Flask AI service.
- `socket.io` -> real-time events.
- `nodemailer` -> email verification.
- `multer` -> upload handling.
- `cloudinary` -> image hosting.
- `express-validator` -> request validation.

### Python / pip packages

- `flask` -> AI API.
- `flask-cors` -> allow cross-origin requests.
- `sentence-transformers` -> embeddings.
- `numpy` -> vector operations.
- `faiss` if available -> fast similarity search.

### What happens if removed

- Remove `express`: backend server cannot run.
- Remove `pg`: cannot connect to PostgreSQL.
- Remove `jsonwebtoken`: login token system breaks.
- Remove `sentence-transformers`: AI semantic search cannot work.
- Remove `flask`: AI server cannot run.
- Remove `axios`: Node cannot call Flask easily.

---

## 9. Complete Request Flow

### Full detailed flow

1. User types a message in the app.
2. The screen sends the message to the API client.
3. The client adds history and token if needed.
4. The request reaches the Node backend.
5. Express routes it to the correct controller.
6. If it is an AI request, Node forwards it to Flask.
7. Flask normalizes the text and creates embeddings.
8. FAISS or cosine search finds the best dataset match.
9. The AI service enhances the response.
10. The response returns as JSON.
11. The frontend shows the answer in the chat screen.

### Internal logic

The AI does not create answers from nothing. It searches a prepared knowledge base and then adds contextual guidance. This keeps answers consistent and relevant.

---

## 10. How the Model Trains

### How dataset works

The dataset contains vehicle issues and matching answers.

### How embeddings are created

Each question is converted into a vector by MiniLM.

### How FAISS index is built

The vectors are stored in a similarity index so the best match can be found quickly.

### How semantic search works

The query vector is compared with dataset vectors. The closest semantic meaning is selected.

### How similarity matching works

The system measures how close the query embedding is to the stored question embeddings.

### How responses are selected

The answer belonging to the most similar question is returned and then improved with extra guidance.

### Beginner example

If the user says, “gari start nahi ho rahi,” the model searches the dataset for questions about starting issues and returns the most suitable answer about battery, starter, or ignition checks.

---

## 11. How to Present This FYP

### Possible panel questions and short answers

**Q: What is the purpose of your project?**
It is a vehicle workshop platform that helps users report issues, get mechanic support, and chat with an AI assistant.

**Q: Why did you use Node.js?**
Node.js is good for building fast APIs and handling the backend workflow.

**Q: Why did you use Flask for AI?**
Flask is lightweight and suitable for running the AI service separately.

**Q: What AI model are you using?**
The project uses `all-MiniLM-L6-v2` with Sentence Transformers.

**Q: Why semantic search instead of generative AI?**
Because the system needs accurate, grounded, and fast answers for vehicle issues.

**Q: How does the backend start?**
It starts from `server.js`, and development mode starts both Node and Flask.

**Q: How is data stored?**
Structured data is stored in PostgreSQL, and images are stored in Cloudinary with URLs saved in the database.

**Q: How do you manage authentication?**
The system uses JWT tokens.

### Technical explanations to remember

- Express handles API routes.
- Controllers contain logic.
- Models execute SQL queries.
- Flask runs the semantic AI.
- Sentence Transformers create embeddings.
- FAISS searches vectors.

### Limitations

- The AI is retrieval-based, not a full generative assistant.
- FAISS may not be available in every environment.
- Answers depend on the quality of the dataset.

### Future improvements

- Better multilingual support.
- Voice assistant.
- IoT diagnostics.
- Predictive maintenance.
- Cloud deployment.

---

## 12. Memorization Mode

### Easy summaries

- **Frontend**: user interface.
- **Backend**: API and logic.
- **Flask**: AI inference service.
- **PostgreSQL**: structured storage.
- **MiniLM**: sentence embedding model.
- **FAISS**: vector search tool.

### Quick revision notes

- User sends message from mobile app.
- Node backend receives the request.
- Flask AI searches the knowledge base.
- PostgreSQL stores app data.
- Cloudinary stores images.

### Important keywords

`Express`, `JWT`, `PostgreSQL`, `Flask`, `Sentence Transformers`, `MiniLM`, `FAISS`, `semantic search`, `embedding`, `Cloudinary`, `Socket.IO`.

### Technical terms with simple meanings

- **Embedding**: a numerical representation of text.
- **Semantic search**: search by meaning.
- **Middleware**: code that runs before the controller.
- **JWT**: login token.
- **FAISS**: fast vector search library.

---

## 13. Visual Architecture

### System architecture

```text
Mobile App -> Node.js Backend -> PostgreSQL
                 |
                 v
             Flask AI Service -> MiniLM + FAISS + Dataset
```

### Frontend/backend communication

```text
Screen -> API Client -> Backend API -> JSON Response -> Screen
```

### AI pipeline

```text
User Query -> Normalize -> Embed -> Search -> Match -> Answer
```

### Database flow

```text
Users -> Requests -> Bids -> Appointments
Users -> Chats
Users -> Complaints
Requests -> Images
```

### Request flow

```text
Input -> Route -> Middleware -> Controller -> Model/AI -> Output
```

---

## 14. Debugging and Development

### How to run the project

- Start PostgreSQL.
- Start the Node backend.
- Start the Flask AI service.
- Run the Expo frontend.

### How to debug backend

- Check terminal logs from `server.js`.
- Inspect API routes and controller messages.
- Verify environment variables.

### How to debug Flask

- Check `backend.py` logs.
- Confirm model files exist.
- Test `/health` and `/api/chat/message`.

### How to debug PostgreSQL

- Check `config/database.js` connection logs.
- Confirm `.env` database values.
- Use SQL queries to inspect tables.

### How to inspect APIs

- Use Postman or browser requests.
- Call `/api/docs` for AI service documentation.
- Call `/health` for status.

### How to test endpoints

- Login API
- Requests API
- Chat API
- Upload API
- AI health endpoint

### Where errors appear

- Backend errors appear in the Node terminal.
- AI errors appear in the Python terminal.
- Database errors appear when PostgreSQL queries fail.

---

## Final Viva Reminder

If the panel asks you to explain the project in one line, say:

**Wrentchup is a vehicle workshop support system that connects customers, mechanics, and an AI assistant through a React Native frontend, a Node.js backend, a PostgreSQL database, and a Flask semantic search engine.**
