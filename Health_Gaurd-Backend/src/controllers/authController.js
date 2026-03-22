import User from "../models/User.js";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";

const generateToken = (payload) => {
  return jwt.sign(
    payload,
    process.env.JWT_SECRET || "fallback_secret",
    { expiresIn: "7d" }
  );
};

// In-memory store for when MongoDB Atlas cluster is offline
const fallbackUsers = [];

// SIGNUP
export const signup = async (req, res) => {
  try {
    const { first_name, last_name, email, password } = req.body;

    if (!first_name || !email || !password)
      return res.status(400).json({ message: "Missing fields" });

    // 🔴 FALLBACK MODE IF ATLAS IS DOWN
    if (mongoose.connection.readyState !== 1) {
      console.warn("⚠️ DB offline. Using in-memory signup.");
      const exists = fallbackUsers.find((u) => u.email === email);
      if (exists) return res.status(400).json({ message: "Email already registered" });

      const newUser = {
        _id: Date.now().toString(),
        first_name,
        last_name,
        email,
        password, // Not hashed in-memory, just for local testing
        role: "user"
      };
      
      fallbackUsers.push(newUser);
      const token = generateToken({ id: newUser._id, role: newUser.role });
      return res.json({
        success: true,
        message: "User registered successfully (Offline Mode)",
        token,
        user: { id: newUser._id, first_name, last_name, email, role: newUser.role }
      });
    }

    // 🟢 STANDARD DB FLOW
    const exists = await User.findOne({ email });
    if (exists)
      return res.status(400).json({ message: "Email already registered" });

    const user = await User.create({ first_name, last_name, email, password });
    const token = generateToken({ id: user._id, role: user.role });

    res.json({
      success: true,
      message: "User registered successfully",
      token,
      user: {
        id: user._id,
        first_name,
        last_name,
        email: user.email,
        role: user.role
      }
    });

  } catch (err) {
    console.error("Signup Error:", err);
    res.status(500).json({ message: "Server Error" });
  }
};

// LOGIN
export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password)
      return res.status(400).json({ message: "Missing email or password" });

    // 🔴 FALLBACK MODE IF ATLAS IS DOWN
    if (mongoose.connection.readyState !== 1) {
      console.warn("⚠️ DB offline. Using in-memory login.");
      const user = fallbackUsers.find((u) => u.email === email && u.password === password);
      if (!user) return res.status(400).json({ message: "Invalid email or password (Offline Mode)" });

      const token = generateToken({ id: user._id, role: user.role });
      return res.json({
        success: true,
        message: "Login successful (Offline Mode)",
        token,
        user: { id: user._id, first_name: user.first_name, last_name: user.last_name, email: user.email, role: user.role }
      });
    }

    // 🟢 STANDARD DB FLOW
    const user = await User.findOne({ email }).select("+password");
    if (!user)
      return res.status(400).json({ message: "Invalid email or password" });

    const valid = await user.comparePassword(password);
    if (!valid)
      return res.status(400).json({ message: "Invalid email or password" });

    const token = generateToken({ id: user._id, role: user.role });

    res.json({
      success: true,
      message: "Login successful",
      token,
      user: {
        id: user._id,
        first_name: user.first_name,
        last_name: user.last_name,
        email: user.email,
        role: user.role
      }
    });

  } catch (err) {
    console.error("Login Error:", err);
    res.status(500).json({ message: "Server Error" });
  }
};

// CURRENT USER
export const currentUser = (req, res) => {
  res.json({
    success: true,
    user: req.user
  });
};
