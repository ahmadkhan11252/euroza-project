import { Router } from "express";
import mongoose from "mongoose";
import { z } from "zod";
import { Application } from "../models/Application.js";
import { Appointment } from "../models/Appointment.js";
import { requireAuth, loadUser } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { presentAppointment } from "./dashboard.js";

const router = Router();

const rescheduleSchema = z.object({
  dateTime: z.string().refine((value) => !Number.isNaN(Date.parse(value)), "Choose a valid date and time.")
});

router.use(requireAuth, loadUser);

router.get("/", async (req, res) => {
  const applications = await Application.find({ user: req.user._id }).select("_id");
  const appointments = await Appointment.find({ application: { $in: applications.map((item) => item._id) } })
    .sort({ dateTime: 1 })
    .populate("consultant", "name");
  res.json({ appointments: appointments.map(presentAppointment) });
});

router.patch("/:id/reschedule", validate(rescheduleSchema), async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ error: "That appointment was not found." });
  const appointment = await Appointment.findById(req.params.id);
  if (!appointment) return res.status(404).json({ error: "That appointment was not found." });
  const application = await Application.findOne({ _id: appointment.application, user: req.user._id }).select("_id");
  if (!application) return res.status(404).json({ error: "That appointment was not found." });
  appointment.dateTime = new Date(req.body.dateTime);
  appointment.status = "rescheduled";
  await appointment.save();
  await appointment.populate("consultant", "name");
  res.json({ appointment: presentAppointment(appointment) });
});

export default router;
