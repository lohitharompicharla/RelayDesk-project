import mongoose from "mongoose";
import {
  Deliverable,
  type DeliverableType,
} from "../models/Deliverable.js";
import { Approval, type ApprovalStatus } from "../models/Approval.js";
import { Milestone } from "../models/Milestone.js";
import { logActivity, type ActorContext } from "./activityService.js";
import { ServiceError } from "./clientService.js";
import { resolveProject } from "./projectService.js";

export async function listDeliverables(projectId?: string) {
  const query: Record<string, unknown> = {};
  if (projectId && mongoose.isValidObjectId(projectId)) {
    query.projectId = new mongoose.Types.ObjectId(projectId);
  }
  return Deliverable.find(query)
    .populate("projectId", "name")
    .populate("milestoneId", "title")
    .sort({ submittedAt: -1 })
    .lean();
}

export async function listApprovals(filters?: {
  projectId?: string;
  status?: string;
}) {
  const query: Record<string, unknown> = {};
  if (filters?.projectId && mongoose.isValidObjectId(filters.projectId)) {
    query.projectId = new mongoose.Types.ObjectId(filters.projectId);
  }
  if (filters?.status && filters.status !== "all") {
    query.status = filters.status;
  }

  return Approval.find(query)
    .populate({
      path: "projectId",
      select: "name status portalToken portalEnabled clientId",
      populate: { path: "clientId", select: "name company email" },
    })
    .populate("deliverableId", "title description linkUrl type status")
    .sort({ requestedAt: -1 })
    .lean();
}

export async function createClientUpdate(
  input: {
    projectId?: string;
    projectName?: string;
    milestoneId?: string;
    title: string;
    summary: string;
    linkUrl?: string;
    type?: DeliverableType;
  },
  actor: ActorContext
) {
  const projectRef = input.projectId || input.projectName;
  if (!projectRef) {
    throw new ServiceError("projectId or projectName is required", 400);
  }
  const project = await resolveProject(projectRef);

  let milestoneId: mongoose.Types.ObjectId | undefined;
  if (input.milestoneId && mongoose.isValidObjectId(input.milestoneId)) {
    const m = await Milestone.findOne({
      _id: input.milestoneId,
      projectId: project._id,
    });
    if (m) milestoneId = m._id;
  }

  const deliverable = await Deliverable.create({
    projectId: project._id,
    milestoneId,
    title: input.title.trim(),
    description: input.summary.trim(),
    linkUrl: input.linkUrl?.trim(),
    type: input.type || "client_update",
    status: "draft",
    submittedBy: actor.name,
    submittedAt: new Date(),
  });

  await logActivity({
    projectId: project._id,
    entityType: "deliverable",
    entityId: String(deliverable._id),
    action: "client_update_created",
    summary: `Prepared client update "${deliverable.title}" for "${project.name}"`,
    actor,
  });

  return deliverable;
}

export async function submitForApproval(
  input: {
    projectId?: string;
    projectName?: string;
    deliverableId?: string;
    title: string;
    summary?: string;
    linkUrl?: string;
  },
  actor: ActorContext
) {
  const projectRef = input.projectId || input.projectName;
  if (!projectRef) {
    throw new ServiceError("projectId or projectName is required", 400);
  }
  const project = await resolveProject(projectRef);

  let deliverableId: mongoose.Types.ObjectId | undefined;
  if (input.deliverableId) {
    if (!mongoose.isValidObjectId(input.deliverableId)) {
      throw new ServiceError("Invalid deliverableId", 400);
    }
    const existingDel = await Deliverable.findById(input.deliverableId);
    if (!existingDel) {
      throw new ServiceError("Deliverable not found", 404);
    }
    existingDel.status = "pending_approval";
    await existingDel.save();
    deliverableId = existingDel._id;
  } else {
    const createdDel = await Deliverable.create({
      projectId: project._id,
      title: input.title.trim(),
      description: (input.summary || input.title).trim(),
      linkUrl: input.linkUrl?.trim(),
      type: "design",
      status: "pending_approval",
      submittedBy: actor.name,
      submittedAt: new Date(),
    });
    deliverableId = createdDel._id;
  }

  const approval = await Approval.create({
    projectId: project._id,
    deliverableId,
    title: input.title.trim(),
    summary: input.summary?.trim() || "",
    status: "pending",
    requestedBy: actor.name,
    requestedAt: new Date(),
  });

  await logActivity({
    projectId: project._id,
    entityType: "approval",
    entityId: String(approval._id),
    action: "approval_requested",
    summary: `Submitted "${approval.title}" for client approval in "${project.name}"`,
    actor,
  });

  return Approval.findById(approval._id)
    .populate("projectId", "name portalToken")
    .populate("deliverableId")
    .lean();
}

export async function recordApprovalDecision(
  input: {
    approvalId: string;
    decision: Exclude<ApprovalStatus, "pending">;
    decidedBy?: string;
    clientComment?: string;
  },
  actor: ActorContext
) {
  if (!mongoose.isValidObjectId(input.approvalId)) {
    throw new ServiceError("Invalid approvalId", 400);
  }
  const approval = await Approval.findById(input.approvalId);
  if (!approval) {
    throw new ServiceError("Approval request not found", 404);
  }

  approval.status = input.decision;
  approval.decidedBy = input.decidedBy?.trim() || actor.name;
  approval.decidedAt = new Date();
  if (input.clientComment !== undefined) {
    approval.clientComment = input.clientComment.trim();
  }
  await approval.save();

  if (approval.deliverableId) {
    await Deliverable.findByIdAndUpdate(approval.deliverableId, {
      $set: {
        status:
          input.decision === "approved" ? "approved" : "changes_requested",
      },
    });
  }

  await logActivity({
    projectId: approval.projectId,
    entityType: "approval",
    entityId: String(approval._id),
    action:
      input.decision === "approved"
        ? "approval_approved"
        : "approval_changes_requested",
    summary:
      input.decision === "approved"
        ? `Client approved "${approval.title}"${
            approval.decidedBy ? ` (${approval.decidedBy})` : ""
          }`
        : `Client requested revisions on "${approval.title}"`,
    actor,
    metadata: { comment: approval.clientComment },
  });

  return Approval.findById(approval._id)
    .populate("projectId", "name")
    .populate("deliverableId")
    .lean();
}
