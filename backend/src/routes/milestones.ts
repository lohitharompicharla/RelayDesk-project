import { Router } from "express";
import { z } from "zod";
import {
  requireAuth,
  type AuthenticatedRequest,
} from "../middleware/auth.js";
import {
  createMilestone,
  deleteMilestone,
  listMilestones,
  updateMilestone,
} from "../services/milestoneService.js";

const router = Router();
router.use(requireAuth);

const createSchema = z.object({
  projectId: z.string(),
  title: z.string().min(2),
  description: z.string().optional(),
  deadline: z.string().optional(),
  status: z.enum(["pending", "in_progress", "completed"]).optional(),
  order: z.number().optional(),
});

const updateSchema = z.object({
  title: z.string().min(2).optional(),
  description: z.string().optional(),
  deadline: z.string().nullable().optional(),
  status: z.enum(["pending", "in_progress", "completed"]).optional(),
  order: z.number().optional(),
});

router.get("/", async (req, res) => {
  const { projectId, status } = req.query;
  const milestones = await listMilestones({
    projectId: typeof projectId === "string" ? projectId : undefined,
    status: typeof status === "string" ? status : undefined,
  });
  res.json({ milestones });
});

router.post("/", async (req: AuthenticatedRequest, res) => {
  const body = createSchema.parse(req.body);
  const milestone = await createMilestone(body, {
    name: req.user!.name,
    source: "web",
    userId: String(req.user!._id),
  });
  res.status(201).json({ milestone });
});

router.patch("/:id", async (req: AuthenticatedRequest, res) => {
  const body = updateSchema.parse(req.body);
  const milestone = await updateMilestone(String(req.params.id), body, {
    name: req.user!.name,
    source: "web",
    userId: String(req.user!._id),
  });
  res.json({ milestone });
});

router.delete("/:id", async (req: AuthenticatedRequest, res) => {
  const result = await deleteMilestone(String(req.params.id), {
    name: req.user!.name,
    source: "web",
    userId: String(req.user!._id),
  });
  res.json(result);
});

export default router;
