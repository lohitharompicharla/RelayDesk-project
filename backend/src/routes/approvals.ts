import { Router } from "express";
import { z } from "zod";
import {
  requireAuth,
  type AuthenticatedRequest,
} from "../middleware/auth.js";
import {
  createClientUpdate,
  listApprovals,
  listDeliverables,
  recordApprovalDecision,
  submitForApproval,
} from "../services/approvalService.js";

const router = Router();
router.use(requireAuth);

const deliverableSchema = z.object({
  projectId: z.string(),
  milestoneId: z.string().optional(),
  title: z.string().min(2),
  summary: z.string().min(2),
  linkUrl: z.string().optional(),
  type: z
    .enum(["client_update", "design", "code", "document", "deployment"])
    .optional(),
});

const submitApprovalSchema = z.object({
  projectId: z.string(),
  deliverableId: z.string().optional(),
  title: z.string().min(2),
  summary: z.string().optional(),
  linkUrl: z.string().optional(),
});

const decisionSchema = z.object({
  decision: z.enum(["approved", "changes_requested"]),
  decidedBy: z.string().optional(),
  clientComment: z.string().optional(),
});

router.get("/", async (req, res) => {
  const { projectId, status } = req.query;
  const approvals = await listApprovals({
    projectId: typeof projectId === "string" ? projectId : undefined,
    status: typeof status === "string" ? status : undefined,
  });
  res.json({ approvals });
});

router.get("/deliverables", async (req, res) => {
  const projectId =
    typeof req.query.projectId === "string" ? req.query.projectId : undefined;
  const deliverables = await listDeliverables(projectId);
  res.json({ deliverables });
});

router.post("/deliverables", async (req: AuthenticatedRequest, res) => {
  const body = deliverableSchema.parse(req.body);
  const deliverable = await createClientUpdate(body, {
    name: req.user!.name,
    source: "web",
    userId: String(req.user!._id),
  });
  res.status(201).json({ deliverable });
});

router.post("/", async (req: AuthenticatedRequest, res) => {
  const body = submitApprovalSchema.parse(req.body);
  const approval = await submitForApproval(body, {
    name: req.user!.name,
    source: "web",
    userId: String(req.user!._id),
  });
  res.status(201).json({ approval });
});

router.patch("/:id/decision", async (req: AuthenticatedRequest, res) => {
  const body = decisionSchema.parse(req.body);
  const approval = await recordApprovalDecision(
    {
      approvalId: String(req.params.id),
      decision: body.decision,
      decidedBy: body.decidedBy || req.user!.name,
      clientComment: body.clientComment,
    },
    {
      name: body.decidedBy || req.user!.name,
      source: "web",
      userId: String(req.user!._id),
    }
  );
  res.json({ approval });
});

export default router;
