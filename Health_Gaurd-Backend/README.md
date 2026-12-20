# HealthGuard Express backend

Open [server.js](server.js) first. Find the URL prefix in an `app.use` call, open its router and follow the named controller function. This matches the layout of [House of the AI](https://github.com/phanome/House-of-the-AI/tree/main/backend).

| House of the AI | HealthGuard | Responsibility |
| --- | --- | --- |
| server.js | [server.js](server.js) | Load environment variables, register routes, connect to MongoDB and listen |
| routes/authRoutes.js | [routes/authRoutes.js](routes/authRoutes.js) | Map login, signup and profile URLs to functions |
| middlewares/authMiddleware.js | [middlewares/authMiddleware.js](middlewares/authMiddleware.js) | Verify the JWT and set `req.user` |
| controllers/authController.js | [controllers/authController.js](controllers/authController.js) | Create accounts, check passwords and sign tokens |
| models/user.model.js | [models/user.model.js](models/user.model.js) | Define user fields and hide the password hash by default |
| routes/chatRoutes.js | [routes/recordRoutes.js](routes/recordRoutes.js) | Protect writes and history reads |
| controllers/chatController.js | [controllers/recordController.js](controllers/recordController.js) | Save and retrieve the signed-in user's data |
| models/chats/* | [models/record.model.js](models/record.model.js) | Keep the existing records collection with a symptom or lifestyle type |

## Trace one request

When you open **My Profile**, [Profile.jsx](../Health_Gaurd-Frontend/src/components/Profile.jsx) calls `api.get("/records/me")`.

1. The Axios base URL adds `/api`. [AuthContext.jsx](../Health_Gaurd-Frontend/src/context/AuthContext.jsx) sets the Authorization header after login or page reload.
2. Express matches `/api/records` in server.js. The router sees the remaining path `/me` and runs `auth` followed by `fetchMyRecords`.
3. The middleware verifies the Bearer token, fetches the user by ID and attaches the user to the request. A missing or invalid token ends the request with HTTP 401.
4. The controller uses `Record.find({ user: req.user._id })` to read up to 50 of that user's newest records.
5. Express returns `{ records }`. React reads `data.records` and displays each item.

## Where data goes

**Signup and login.** The signup controller calls `bcrypt.hash(password, 10)` before saving the user. POST `/api/auth/login` looks up the email, selects the password hash and calls `bcrypt.compare(password, user.password)`. Signup and login both call `sendSession`. HealthGuard keeps the token in the JSON response because React stores it and sends it as a Bearer token. House of the AI uses a cookie. GET `/api/auth/me` returns the user loaded by middleware.

**AI.** [aiRoutes.js](routes/aiRoutes.js) runs authentication before [aiController.js](controllers/aiController.js) forwards the request to [server.py](../Server/server.py). The Express controller strips the `/api/ai` prefix and returns Python's JSON. Change prompts and provider settings in Python.

| POST under /api/ai | Input | Result |
| --- | --- | --- |
| /symptom-checker | message | response containing structured results |
| /lifestyle-enhancer | inputData object | report text |
| /upload-report | multipart file field named file, up to 20 MB | filename, raw_text and parsed_values |

Each symptom check uses only the current message. The Python service has no JWT check of its own. Restrict direct access to it in deployment.

**Saving records.** Generating an AI result and saving it are separate actions. POST `/api/records` accepts `type`, `inputData` and optional `aiResult` text. Express takes the owner from the session. GET `/api/records/me` returns the latest 50 records in `{ records }`. Both result screens use **Save to profile** to submit the original input and result. Symptoms are saved without the automatically appended location. The profile renders structured symptom JSON and lifestyle report text.

## Run locally

From this directory, install dependencies with `npm install`. Copy `.env.example` to `.env` if needed. Set `MONGO_URI`, a private `JWT_SECRET`, `FRONTEND_ORIGIN` and `PYTHON_SERVER_URL`. Start MongoDB or configure Atlas, then run `npm run dev`. The default Express port is 8080. Run Python separately on port 5500 for AI requests. Use `npm start` for deployment.

Run `npm test` for in-process Express tests with simulated database and Python calls. These tests need no credentials.
