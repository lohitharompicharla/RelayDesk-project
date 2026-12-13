import { Router } from "express";
import { z } from "zod";
import { Project } from "../models/Project.js";
import { Milestone } from "../models/Milestone.js";
import { Task } from "../models/Task.js";
import { Deliverable } from "../models/Deliverable.js";
import { Approval } from "../models/Approval.js";
import { recordApprovalDecision } from "../services/approvalService.js";
import { logActivity } from "../services/activityService.js";

const router = Router();

const portalDecisionSchema = z.object({
  approvalId: z.string(),
  decision: z.enum(["approved", "changes_requested"]),
  clientName: z.string().min(2),
  comment: z.string().optional(),
});

const portalCommentSchema = z.object({
  clientName: z.string().min(2),
  comment: z.string().min(2),
});

router.get("/:token", async (req, res) => {
  const project = await Project.findOne({ portalToken: req.params.token })
    .populate("clientId", "name company email")
    .lean();

  if (!project || !project.portalEnabled) {
    res.status(404).json({
      error: "This client approval portal link is invalid or has been revoked.",
    });
    return;
  }

  const [milestones, tasks, deliverables, approvals] = await Promise.all([
    Milestone.find({ projectId: project._id })
      .sort({ order: 1, deadline: 1 })
      .lean(),
    Task.find({ projectId: project._id }, "title status priority deadline").lean(),
    Deliverable.find({ projectId: project._id })
      .sort({ submittedAt: -1 })
      .lean(),
    Approval.find({ projectId: project._id })
      .populate("deliverableId", "title description linkUrl type status")
      .sort({ requestedAt: -1 })
      .lean(),
  ]);

  res.json({
    project: {
      id: String(project._id),
      name: project.name,
      description: project.description,
      status: project.status,
      startDate: project.startDate,
      deadline: project.deadline,
      completionPercentage: project.completionPercentage,
      client: project.clientId,
    },
    milestones,
    taskSummary: {
      total: tasks.length,
      completed: tasks.filter((t) => t.status === "Completed").length,
    },
    deliverables,
    approvals,
  });
});

router.post("/:token/decision", async (req, res) => {
  const project = await Project.findOne({ portalToken: req.params.token });
  if (!project || !project.portalEnabled) {
    res.status(404).json({
      error: "This client approval portal link is invalid or has been revoked.",
    });
    return;
  }

  const body = portalDecisionSchema.parse(req.body);
  const belongsToProject = await Approval.findOne({
    _id: body.approvalId,
    projectId: project._id,
  });

  if (!belongsToProject) {
    res.status(404).json({ error: "Approval item not found for this project" });
    return;
  }

  const approval = await recordApprovalDecision(
    {
      approvalId: body.approvalId,
      decision: body.decision,
      decidedBy: body.clientName,
      clientComment: body.comment,
    },
    {
      name: body.clientName,
      source: "client_portal",
    }
  );

  res.json({ approval });
});

router.post("/:token/comment", async (req, res) => {
  const project = await Project.findOne({ portalToken: req.params.token });
  if (!project || !project.portalEnabled) {
    res.status(404).json({
      error: "This client approval portal link is invalid or has been revoked.",
    });
    return;
  }

  const body = portalCommentSchema.parse(req.body);
  const log = await logActivity({
    projectId: project._id,
    entityType: "project",
    entityId: String(project._id),
    action: "client_comment",
    summary: `Client feedback from ${body.clientName}: "${body.comment}"`,
    actor: {
      name: body.clientName,
      source: "client_portal",
    },
  });

  res.status(201).json({ activity: log });
});

export default router;
