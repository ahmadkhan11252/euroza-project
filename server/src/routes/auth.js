import { scryptSync, timingSafeEqual } from "node:crypto";
import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import rateLimit from "express-rate-limit";
import { z } from "zod";
import { User } from "../models/User.js";
import { validate } from "../middleware/validate.js";
import { loadUser, requireAuth } from "../middleware/auth.js";
import { publicUser } from "../constants.js";

const router = Router();

const registerSchema = z.object({
  name: z.string().trim().min(2, "Enter your full name.").max(80),
  email: z.string().trim().email("Enter a valid email address.").max(120),
  password: z.string().min(8, "Use at least 8 characters.").max(80)
});

const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address."),
  password: z.string().min(1, "Enter your password.")
});

const loginLimiter = rateLimit({
  windowMs: 2 * 60 * 1000,
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many sign-in attempts. Wait 2 minutes and try again." }
});

function scryptMatches(password, salt, hash) {
  try {
    const actual = scryptSync(String(password || ""), String(salt || ""), 32);
    const expected = Buffer.from(String(hash || ""), "base64");
    if (expected.length !== actual.length) return false;
    return timingSafeEqual(actual, expected);
  } catch (error) {
    return false;
  }
}

function signToken(user) {
  return jwt.sign({ sub: String(user._id), role: user.role }, process.env.JWT_SECRET, { expiresIn: "7d" });
}

router.post("/register", validate(registerSchema), async (req, res) => {
  const email = req.body.email.toLowerCase();
  const existing = await User.findOne({ email }).select("_id");
  if (existing) return res.status(409).json({ error: "An account with that email already exists." });
  const passwordHash = await bcrypt.hash(req.body.password, 10);
  const user = await User.create({
    name: req.body.name,
    email,
    passwordHash,
    role: "applicant"
  });
  res.status(201).json({ token: signToken(user), user: publicUser(user) });
});

router.post("/login", loginLimiter, validate(loginSchema), async (req, res) => {
  const user = await User.findOne({ email: req.body.email.toLowerCase() });
  const matches = user
    ? (user.passwordSalt
      ? scryptMatches(req.body.password, user.passwordSalt, user.passwordHash)
      : await bcrypt.compare(req.body.password, user.passwordHash))
    : false;
  if (!user || !matches) return res.status(401).json({ error: "That email or password is not right." });
  if (user.passwordSalt && !user.verifiedAt) {
    return res.status(403).json({ error: "Open the verification link in your email before you sign in." });
  }
  const populated = await User.findById(user._id).select("-passwordHash").populate("assignedConsultant", "name email role");
  res.json({ token: signToken(user), user: publicUser(populated) });
});

router.get("/me", requireAuth, loadUser, (req, res) => {
  res.json({ user: publicUser(req.user) });
});

export default router;
