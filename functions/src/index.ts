import * as functions from "firebase-functions";
import express from "express";
import cors from "cors";

// Route handlers
import progressHandler from "./api/progress/index.js";
import progressUpdateHandler from "./api/progress/update.js";
import resultsCreateHandler from "./api/results/create.js";
import resultsGetHandler from "./api/results/get.js";
import submissionsCreateHandler from "./api/submissions/create.js";
import submissionsMeHandler from "./api/submissions/me.js";
import usersMeHandler from "./api/users/me.js";
import usersCreateHandler from "./api/users/create.js";
import { authenticate } from "./middleware/auth.js";

const app = express();

// Middleware
app.use(cors({ origin: true }));
app.use(express.json());

// --- Routes ---

// Progress
app.get("/progress", authenticate, progressHandler);
app.post("/progress/update", authenticate, progressUpdateHandler);

// Results
app.post("/results/create", authenticate, resultsCreateHandler);
app.get("/results/get", resultsGetHandler);

// Submissions
app.post("/submissions/create", authenticate, submissionsCreateHandler);
app.get("/submissions/me", authenticate, submissionsMeHandler);

// Users
app.post("/users/create", usersCreateHandler);
app.get("/users/me", authenticate, usersMeHandler);

// Expose Express API as a single Cloud Function
export const api = functions.https.onRequest(app);
