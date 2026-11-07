import jwt from "jsonwebtoken";
import { User } from "../models/User.js";

export function requireAuth(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (!token) return res.status(401).json({ error: "Sign in to continue." });
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.auth = { id: payload.sub, role: payload.role };
    next();
  } catch {
    res.status(401).json({ error: "Your session has ended. Sign in again." });
  }
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.auth?.role)) {
      return res.status(403).json({ error: "You do not have access to that action." });
    }
    next();
  };
}

export async function loadUser(req, res, next) {
  const user = await User.findById(req.auth.id).select("-passwordHash").populate("assignedConsultant", "name email role");
  if (!user) return res.status(401).json({ error: "Sign in to continue." });
  req.user = user;
  next();
}
