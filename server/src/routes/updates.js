import { Router } from "express";
import mongoose from "mongoose";
import { Update } from "../models/Update.js";
import { requireAuth, loadUser } from "../middleware/auth.js";
import { presentUpdate } from "./dashboard.js";

const router = Router();

router.use(requireAuth, loadUser);

router.get("/", async (req, res) => {
  const updates = await Update.find({ user: req.user._id }).sort({ createdAt: -1 });
  res.json({ updates: updates.map(presentUpdate) });
});

router.patch("/:id/read", async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ error: "That update was not found." });
  const update = await Update.findOneAndUpdate(
    { _id: req.params.id, user: req.user._id },
    { read: true },
    { new: true }
  );
  if (!update) return res.status(404).json({ error: "That update was not found." });
  res.json({ update: presentUpdate(update) });
});

export default router;
