import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/user.model.js";

function sendSession(res, user, message) {
  const { _id, first_name, last_name, email, role } = user;
  const token = jwt.sign({ id: _id, role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
  });

  res.json({
    success: true,
    message,
    token,
    user: { id: _id, first_name, last_name, email, role },
  });
}

export async function signup(req, res, next) {
  try {
    const { first_name, last_name, email, password } = req.body;
    if (![first_name, email, password].every(value => typeof value === "string" && value.trim())) {
      return res.status(400).json({ message: "Missing fields" });
    }

    const emailTaken = await User.exists({ email });
    if (emailTaken) {
      return res.status(400).json({ message: "Email already registered" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await User.create({
      first_name,
      last_name,
      email,
      password: hashedPassword,
    });
    sendSession(res, user, "User registered successfully");
  } catch (err) {
    next(err);
  }
}

export async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    if (typeof email !== "string" || !email || typeof password !== "string" || !password) {
      return res.status(400).json({ message: "Missing email or password" });
    }

    const user = await User.findOne({ email }).select("+password");
    const passwordMatches = user && await bcrypt.compare(password, user.password);
    if (!passwordMatches) {
      return res.status(400).json({ message: "Invalid email or password" });
    }

    sendSession(res, user, "Login successful");
  } catch (err) {
    next(err);
  }
}

export function getMe(req, res) {
  res.json({ success: true, user: req.user });
}
