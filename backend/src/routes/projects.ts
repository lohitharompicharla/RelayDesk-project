import { Router } from "express";
import { z } from "zod";
import {
  requireAuth,
  type AuthenticatedRequest,
} from "../middleware/auth.js";
import {
  createProject,
  deleteOrArchiveProject,
  getProjectDetail,
  listProjects,
  rotateProjectPortalToken,
  updateProject,
} from "../services/projectService.js";

const router = Router();
router.use(requireAuth);

const createSchema = z.object({
  name: z.string().min(2),
  description: z.string().optional(),
  clientId: z.string().optional(),
  clientName: z.string().optional(),
  status: z
    .enum(["planning", "active", "in_review", "completed", "archived"])
    .optional(),
  startDate: z.string().optional(),
  deadline: z.string(),
  budget: z.number().min(0).optional(),
  currency: z.string().optional(),
  assignedMembers: z.array(z.string()).optional(),
});

const updateSchema = z.object({
  name: z.string().min(2).optional(),
  description: z.string().optional(),
  clientId: z.string().optional(),
  status: z
    .enum(["planning", "active", "in_review", "completed", "archived"])
    .optional(),
  startDate: z.string().optional(),
  deadline: z.string().optional(),
  budget: z.number().min(0).optional(),
  currency: z.string().optional(),
  assignedMembers: z.array(z.string()).optional(),
  completionPercentage: z.number().min(0).max(100).optional(),
  portalEnabled: z.boolean().optional(),
});

router.get("/", async (req, res) => {
  const { status, clientId, search, includeArchived } = req.query;
  const projects = await listProjects({
    status: typeof status === "string" ? status : undefined,
    clientId: typeof clientId === "string" ? clientId : undefined,
    search: typeof search === "string" ? search : undefined,
    includeArchived: includeArchived === "true",
  });
  res.json({ projects });
});

router.get("/:id", async (req, res) => {
  const detail = await getProjectDetail(String(req.params.id));
  res.json(detail);
});

router.post("/", async (req: AuthenticatedRequest, res) => {
  const body = createSchema.parse(req.body);
  const project = await createProject(body, {
    name: req.user!.name,
    source: "web",
    userId: String(req.user!._id),
  });
  res.status(201).json({ project });
});

router.patch("/:id", async (req: AuthenticatedRequest, res) => {
  const body = updateSchema.parse(req.body);
  const project = await updateProject(String(req.params.id), body, {
    name: req.user!.name,
    source: "web",
    userId: String(req.user!._id),
  });
  res.json({ project });
});

router.post("/:id/portal-token", async (req: AuthenticatedRequest, res) => {
  const portalEnabled =
    typeof req.body?.portalEnabled === "boolean"
      ? req.body.portalEnabled
      : undefined;
  const project = await rotateProjectPortalToken(
    String(req.params.id),
    portalEnabled,
    {
      name: req.user!.name,
      source: "web",
      userId: String(req.user!._id),
    }
  );
  res.json({ project });
});

router.delete("/:id", async (req: AuthenticatedRequest, res) => {
  const hardDelete = req.query.permanent === "true";
  const result = await deleteOrArchiveProject(String(req.params.id), hardDelete, {
    name: req.user!.name,
    source: "web",
    userId: String(req.user!._id),
  });
  res.json(result);
});

export default router;
