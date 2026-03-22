import express from "express";
import {
  signup,
  login,
  currentUser,
} from "../controllers/authController.js";
import authMiddleware from "../middleware/authMiddleware.js";

const router = express.Router();

/*
|--------------------------------------------------------------------------
| Auth Routes
|--------------------------------------------------------------------------
| Base path: /api/auth
|
| Public:
|   POST /signup
|   POST /login
|
| Protected:
|   GET  /me
|--------------------------------------------------------------------------
*/

// Public routes
router.post("/signup", signup);
router.post("/login", login);

// Protected routes
router.get("/me", authMiddleware, currentUser);

export default router;
