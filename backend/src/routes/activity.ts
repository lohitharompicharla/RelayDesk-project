import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import { listActivity } from "../services/activityService.js";

const router = Router();
router.use(requireAuth);

router.get("/", async (req, res) => {
  const projectId =
    typeof req.query.projectId === "string" ? req.query.projectId : undefined;
  const entityType =
    typeof req.query.entityType === "string" ? req.query.entityType : undefined;
  const limit = req.query.limit ? Number(req.query.limit) : 60;

  const activity = await listActivity({ projectId, entityType, limit });
  res.json({ activity });
});

export default router;
