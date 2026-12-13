import { Router } from "express";
import { z } from "zod";
import {
  requireAuth,
  type AuthenticatedRequest,
} from "../middleware/auth.js";
import {
  createTask,
  deleteTask,
  listTasks,
  updateTask,
} from "../services/taskService.js";

const router = Router();
router.use(requireAuth);

const createSchema = z.object({
  projectId: z.string(),
  milestoneId: z.string().optional(),
  title: z.string().min(2),
  description: z.string().optional(),
  status: z.enum(["To Do", "In Progress", "In Review", "Completed"]).optional(),
  priority: z.enum(["low", "medium", "high", "urgent"]).optional(),
  assignee: z.string().optional(),
  deadline: z.string().optional(),
});

const updateSchema = z.object({
  title: z.string().min(2).optional(),
  description: z.string().optional(),
  status: z.enum(["To Do", "In Progress", "In Review", "Completed"]).optional(),
  priority: z.enum(["low", "medium", "high", "urgent"]).optional(),
  assignee: z.string().optional(),
  deadline: z.string().nullable().optional(),
  milestoneId: z.string().nullable().optional(),
  order: z.number().optional(),
});

router.get("/", async (req, res) => {
  const { projectId, milestoneId, status, priority, assignee, search } =
    req.query;
  const tasks = await listTasks({
    projectId: typeof projectId === "string" ? projectId : undefined,
    milestoneId: typeof milestoneId === "string" ? milestoneId : undefined,
    status: typeof status === "string" ? status : undefined,
    priority: typeof priority === "string" ? priority : undefined,
    assignee: typeof assignee === "string" ? assignee : undefined,
    search: typeof search === "string" ? search : undefined,
  });
  res.json({ tasks });
});

router.post("/", async (req: AuthenticatedRequest, res) => {
  const body = createSchema.parse(req.body);
  const task = await createTask(body, {
    name: req.user!.name,
    source: "web",
    userId: String(req.user!._id),
  });
  res.status(201).json({ task });
});

router.patch("/:id", async (req: AuthenticatedRequest, res) => {
  const body = updateSchema.parse(req.body);
  const task = await updateTask(String(req.params.id), body, {
    name: req.user!.name,
    source: "web",
    userId: String(req.user!._id),
  });
  res.json({ task });
});

router.delete("/:id", async (req: AuthenticatedRequest, res) => {
  const result = await deleteTask(String(req.params.id), {
    name: req.user!.name,
    source: "web",
    userId: String(req.user!._id),
  });
  res.json(result);
});

export default router;
