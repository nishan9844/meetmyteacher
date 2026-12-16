import { Router } from "express";
import User from "../models/User.js";
import { requireAdmin, requireAuth } from "../middleware/auth.js";

const router = Router();

router.get("/overview", requireAuth, requireAdmin, async (_request, response) => {
  const [totalUsers, students, teachers, admins] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ role: "student" }),
    User.countDocuments({ role: "teacher" }),
    User.countDocuments({ role: "admin" }),
  ]);

  return response.json({ totalUsers, students, teachers, admins });
});

export default router;
