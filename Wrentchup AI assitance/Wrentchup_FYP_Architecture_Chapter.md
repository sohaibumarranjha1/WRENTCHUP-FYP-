# Wrentchup System Architecture and AI Integration

## 1. Backend Architecture

The backend of Wrentchup is implemented with Node.js and Express.js and serves as the central application layer between the mobile frontend, the PostgreSQL database, and the separate Flask-based AI service. Its main purpose is to manage business logic, authentication, request validation, data persistence, AI request routing, and real-time communication.

The backend is required because the mobile application must not communicate directly with the database or the AI engine. A backend layer provides a secure, structured, and maintainable way to process requests, enforce access control, and keep sensitive credentials isolated from the client.

The Express architecture used in the project follows a modular route-controller-model pattern. The application starts from `server.js`, where the Express app is created, middleware is registered, routes are mounted, Socket.IO is initialized, and the HTTP server begins listening on the configured port. In development, `npm run dev` launches `scripts/dev.js`, which starts the Node backend and the AI service together.

### Backend Responsibilities

- Handle authentication and role-based access control.
- Process customer requests, bids, appointments, complaints, and uploads.
- Communicate with PostgreSQL through parameterized SQL queries.
- Proxy chatbot requests to the Flask AI inference service.
- Broadcast real-time events through Socket.IO.

### Request Processing Flow

```text
Mobile App / Web Client
        |
        v
Express Route
        |
        v
Middleware Layer
(auth, role, validation)
        |
        v
Controller
        |
        v
Database Model / AI Proxy
        |
        v
JSON Response
```

### Express.js Structure

- `server.js` initializes the server.
- `routes/` contains API route definitions.
- `controllers/` contains business logic handlers.
- `models/` contains raw SQL data access methods.
- `middleware/` contains authentication and role guards.
- `config/` contains environment and database settings.

### Authentication Handling

Authentication is token-based. During login, the backend verifies the user’s credentials and issues a JWT token. The `auth` middleware reads the token from the `Authorization: Bearer <token>` header, verifies it, and attaches the decoded user payload to the request. The `role` middleware restricts endpoints based on user role, such as customer, mechanic, or admin.

### Server Startup Flow

1. `npm run dev` executes `scripts/dev.js`.
2. The Node backend is launched from `server.js`.
3. The Python AI service is launched from `Wrentchup AI assitance/backend.py`.
4. The Express server initializes routes, middleware, and Socket.IO.
5. The PostgreSQL pool is created and tested.
6. The application begins accepting HTTP requests.

### AI Communication

The backend includes an AI proxy route that forwards chatbot messages to the Flask service. This keeps the AI system isolated while preserving a single application API for the frontend.

---

## 2. AI Model Architecture

Wrentchup uses a semantic search-based AI architecture powered by Sentence Transformers and a MiniLM embedding model. The selected model is `all-MiniLM-L6-v2`, which is compact, efficient, and suitable for matching vehicle-related questions against a curated knowledge base.

Sentence Transformers convert text into numerical embeddings. A vector embedding is a dense mathematical representation of a sentence that captures meaning rather than just keywords. This allows semantically similar questions such as “my car is not starting,” “starter problem,” and “engine won’t crank” to be matched reliably even when the wording differs.

The knowledge base is stored in `dataset.pkl`. During initialization, each question is converted into an embedding and compared with the user query. If FAISS is available, the system uses vector indexing for fast nearest-neighbor search. If FAISS is not installed, the system falls back to cosine similarity over the precomputed embeddings.

### AI Workflow

```text
User Query
   |
   v
Text Normalization
   |
   v
Embedding Generation
   |
   v
FAISS / Cosine Similarity Search
   |
   v
Best Match Retrieval
   |
   v
Response Enhancement
   |
   v
API Response
```

### AI Features

- Context memory for short follow-up questions.
- Intent detection for issue categorization.
- Response enhancement with causes, inspection advice, and next steps.
- Model-specific hints for vehicle brands commonly used in the local market.

### Why Semantic Search Was Selected

The assistant is designed for a focused vehicle workshop domain. A semantic retrieval model is more reliable than a large generative model because it returns grounded, consistent answers, performs quickly on mobile workflows, and is easier to control in a workshop support context.

---

## 3. Flask AI Server

The AI service runs separately in Python using Flask. Flask was chosen because it is lightweight and ideal for exposing inference endpoints without adding unnecessary complexity. This separation allows the main Node.js application and the AI model to evolve independently.

The Flask backend loads the semantic assistant, the knowledge base, and the embedding index on startup. It exposes endpoints for health checks, chat processing, batch testing, cache management, and model reloads.

### Flask Responsibilities

- Load the trained semantic assistant.
- Receive inference requests from the Node backend.
- Run semantic matching and conversational enhancement.
- Return structured JSON responses.
- Provide diagnostic endpoints for testing and monitoring.

### Inference Pipeline

1. Receive a chat request.
2. Normalize the message text.
3. Detect intent and context.
4. Generate or reuse embeddings.
5. Search the knowledge base.
6. Rank the best semantic match.
7. Enhance the response with domain-specific guidance.
8. Return the final JSON payload.

### Python Environment

The AI service runs inside a virtual environment (`.venv`) to isolate dependencies such as Flask, Sentence Transformers, NumPy, and supporting libraries. This prevents version conflicts and keeps the model runtime stable across machines.

---

## 4. Frontend Integration

The frontend is developed with React Native and Expo. This allows the Wrentchup mobile application to run on mobile platforms while keeping the codebase manageable and cross-platform.

The frontend communicates with the backend through API client modules. The chatbot screen sends the user’s message, user type, user ID, and recent conversation history to the backend. The backend then forwards the request to the Flask AI service and returns the generated response.

Chat requests are sent as JSON. Responses are received as structured JSON objects containing the message text, intent, confidence score, language, and vehicle metadata. Authentication tokens are stored on the client and attached automatically to protected requests.

Images are uploaded through the backend upload route. The server forwards the image to Cloudinary and stores the returned secure URL for later display.

### Communication Flow Diagram

```text
User
  |
  v
React Native / Expo UI
  |
  v
API Client (Axios / ChatbotAPI)
  |
  v
Node.js Backend
  |
  v
Flask AI Service / PostgreSQL / Cloudinary
  |
  v
JSON Response
  |
  v
Mobile UI Update
```

### Real-Time Communication

Socket.IO is used for live updates such as new requests, bid notifications, and message events. This improves responsiveness for customers and mechanics without requiring constant polling.

---

## 5. Database Architecture

Wrentchup uses PostgreSQL as the primary relational database. PostgreSQL was selected because it is reliable, ACID-compliant, and well suited to structured workshop data that depends on relationships between users, requests, bids, vehicles, and appointments.

The schema is defined in `schema.sql`. The application uses raw SQL model classes rather than a full ORM, which keeps the implementation transparent and easier to explain in an academic project.

### Core Tables

- `users` stores customer, mechanic, and admin accounts.
- `vehicles` stores customer vehicle profiles.
- `workshops` stores workshop listings and metadata.
- `requests` stores issue posts and service requests.
- `bids` stores mechanic quotations.
- `appointments` stores scheduled jobs.
- `chats` stores chatbot conversations.
- `complaints` stores user complaints for admin review.
- `request_images` stores uploaded images linked to service requests.

### Relationships

- One user can own many vehicles.
- One customer can create many requests.
- One request can have many bids.
- One request can have multiple images.
- One user can have many chat entries.
- One user can submit many complaints.

### Database Flow

```text
Users
  |
  +--> Vehicles
  +--> Requests
          |
          +--> Bids
          +--> Request Images
          +--> Appointments
  +--> Chats
  +--> Complaints
  +--> Reviews
```

### Image Storage

The application uploads images to Cloudinary. The resulting secure URL is stored in the database so the image can be retrieved later without storing the file directly inside PostgreSQL.

---

## 6. Frameworks and Technologies

### Frontend

**React Native** is used for building the cross-platform mobile application. It provides a native-like user experience while allowing a single codebase.

**Expo** simplifies development, testing, asset management, and device deployment.

### Backend

**Node.js** provides the runtime for server-side execution.

**Express.js** provides the routing and middleware framework for REST APIs.

### AI Layer

**Python** hosts the semantic assistant.

**Flask** exposes the AI inference API.

**Sentence Transformers** generate text embeddings.

**MiniLM** is the lightweight transformer model used for semantic understanding.

**FAISS** accelerates vector similarity search.

### Database and Supporting Tools

**PostgreSQL** stores structured workshop data.

**JWT** is used for authentication.

**bcryptjs** hashes passwords securely.

**Axios** is used for HTTP communication.

**Socket.IO** supports real-time updates.

**Cloudinary** handles image hosting.

**nodemailer** is used for email verification and notifications.

---

## 7. Server Communication

The frontend communicates with the Node backend using JSON-based HTTP requests. The Node backend communicates with the Flask AI service through another HTTP layer. This architecture keeps each layer focused on a single responsibility.

During development, the services use separate ports. The Node backend runs on its configured application port, the Flask AI service runs on a separate AI port, and PostgreSQL listens on its database port.

### Request Lifecycle

```text
1. User submits a request from the app
2. Frontend attaches token and history
3. Request reaches the Node backend
4. Backend validates and routes the request
5. AI messages are forwarded to Flask
6. Flask returns semantic results
7. Node sends the final response back
8. Frontend renders the result
```

---

## 8. AI Training Explanation

The AI system is built using semantic retrieval rather than a large generative training pipeline. The dataset is prepared as a collection of vehicle-related question-answer pairs. These are converted into embeddings and indexed for similarity search.

### Training and Index Preparation

1. Prepare the knowledge-base dataset.
2. Load the MiniLM sentence transformer.
3. Generate embeddings for all questions.
4. Build or load the vector index.
5. Retrieve the best matching response for each query.

### Why This Approach Is Efficient

- It is fast and lightweight.
- It works well on mobile-oriented applications.
- It returns grounded answers from trusted domain content.
- It is easier to maintain than a full generative assistant.
- It reduces the risk of irrelevant or misleading output.

### Semantic Retrieval vs Generative AI

Semantic retrieval finds the most relevant prepared response from the knowledge base. Generative AI creates new text dynamically. For this project, semantic retrieval is preferable because the domain is controlled, the answers must stay accurate, and response consistency is important for workshop support.

---

## 9. System Architecture Diagrams

### Overall System Architecture

```text
[React Native / Expo App]
           |
           v
[Node.js / Express Backend]
      |            |
      v            v
[PostgreSQL]   [Flask AI Service]
                    |
                    v
        [MiniLM Embeddings + FAISS]
```

### Frontend to Backend to AI Flow

```text
User -> Mobile UI -> API Client -> Node Backend -> Flask AI -> JSON Response -> Mobile UI
```

### Database Flow

```text
Users -> Vehicles -> Requests -> Bids -> Appointments
Users -> Chats
Users -> Complaints
Requests -> Request Images
```

### AI Semantic Search Pipeline

```text
Query Text -> Normalization -> Embedding Generation -> Similarity Search -> Best Match -> Enhanced Response
```

### Request-Response Lifecycle

```text
Client Request -> Route -> Middleware -> Controller -> Model/AI Service -> JSON Response -> Client Render
```

---

## 10. Technical Advantages

The Wrentchup architecture provides several technical benefits. It is modular, so each layer can be developed and tested independently. It is scalable, because new APIs, new issue categories, and new database entities can be added without redesigning the whole system. It is lightweight, because the semantic AI layer is efficient enough for mobile usage. It is maintainable, because the route-controller-model structure is easy to trace. It is fast, because semantic retrieval produces responses quickly. It is also extensible, because the system can later support predictive maintenance, richer AI models, or cloud deployment.

---

## 11. Future Improvements

Possible future enhancements include:

- Larger AI models for deeper reasoning.
- Better multilingual support for Urdu, Roman Urdu, and English.
- Voice-based issue reporting.
- Real-time diagnostics using IoT or OBD-II data.
- Cloud deployment for broader access.
- Predictive maintenance based on historical data.
- Mechanic recommendation and ranking systems.
- More advanced conversation memory.

---

## Conclusion

Wrentchup is implemented as a layered vehicle workshop platform with a React Native frontend, a Node.js/Express backend, a PostgreSQL database, and a separate Flask AI semantic search service. This design is practical for a final year project because it is technically clear, easy to explain, and aligned with real-world software engineering principles. The architecture balances maintainability, response quality, and mobile performance, making it suitable for an academic software engineering system.