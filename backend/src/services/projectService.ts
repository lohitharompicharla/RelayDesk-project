import crypto from "node:crypto";
import mongoose from "mongoose";
import { Project, type ProjectStatus } from "../models/Project.js";
import { Milestone } from "../models/Milestone.js";
import { Task } from "../models/Task.js";
import { Deliverable } from "../models/Deliverable.js";
import { Approval } from "../models/Approval.js";
import { ActivityLog } from "../models/ActivityLog.js";
import { logActivity, type ActorContext } from "./activityService.js";
import { resolveClient, ServiceError } from "./clientService.js";

export async function recalculateProjectProgress(
  projectId: string | mongoose.Types.ObjectId
) {
  const pid = new mongoose.Types.ObjectId(String(projectId));
  const [totalTasks, completedTasks, totalMilestones, completedMilestones] =
    await Promise.all([
      Task.countDocuments({ projectId: pid }),
      Task.countDocuments({ projectId: pid, status: "Completed" }),
      Milestone.countDocuments({ projectId: pid }),
      Milestone.countDocuments({ projectId: pid, status: "completed" }),
    ]);

  let completionPercentage = 0;
  if (totalTasks > 0) {
    completionPercentage = Math.round((completedTasks / totalTasks) * 100);
  } else if (totalMilestones > 0) {
    completionPercentage = Math.round(
      (completedMilestones / totalMilestones) * 100
    );
  } else {
    const existing = await Project.findById(pid, "completionPercentage status").lean();
    completionPercentage =
      existing?.status === "completed" ? 100 : existing?.completionPercentage || 0;
  }

  await Project.findByIdAndUpdate(pid, {
    $set: { completionPercentage },
  });

  return completionPercentage;
}

export async function resolveProject(projectRef: string) {
  const trimmed = projectRef.trim();
  if (!trimmed) {
    throw new ServiceError("Project ID or name is required", 400);
  }

  if (mongoose.isValidObjectId(trimmed)) {
    const byId = await Project.findById(trimmed);
    if (!byId) {
      throw new ServiceError(`Project not found for ID: ${trimmed}`, 404);
    }
    return byId;
  }

  const escaped = trimmed.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const exact = await Project.findOne({ name: new RegExp(`^${escaped}$`, "i") });
  if (exact) return exact;

  const partial = await Project.findOne({ name: new RegExp(escaped, "i") });
  if (partial) return partial;

  throw new ServiceError(`Project "${trimmed}" not found`, 404);
}

export async function listProjects(filters?: {
  status?: string;
  clientId?: string;
  search?: string;
  includeArchived?: boolean;
}) {
  const query: Record<string, unknown> = {};
  if (filters?.status && filters.status !== "all") {
    query.status = filters.status;
  } else if (!filters?.includeArchived) {
    query.status = { $ne: "archived" };
  }

  if (filters?.clientId && mongoose.isValidObjectId(filters.clientId)) {
    query.clientId = new mongoose.Types.ObjectId(filters.clientId);
  }

  if (filters?.search?.trim()) {
    const rx = new RegExp(filters.search.trim(), "i");
    query.$or = [{ name: rx }, { description: rx }];
  }

  const projects = await Project.find(query)
    .populate("clientId", "name company email")
    .sort({ createdAt: -1 })
    .lean();

  const projectIds = projects.map((p) => p._id);
  const [tasks, milestones] = await Promise.all([
    Task.find({ projectId: { $in: projectIds } }, "projectId status").lean(),
    Milestone.find(
      { projectId: { $in: projectIds } },
      "projectId status"
    ).lean(),
  ]);

  const taskStats = new Map<string, { total: number; completed: number }>();
  for (const t of tasks) {
    const k = String(t.projectId);
    const cur = taskStats.get(k) || { total: 0, completed: 0 };
    cur.total += 1;
    if (t.status === "Completed") cur.completed += 1;
    taskStats.set(k, cur);
  }

  const milestoneStats = new Map<string, { total: number; completed: number }>();
  for (const m of milestones) {
    const k = String(m.projectId);
    const cur = milestoneStats.get(k) || { total: 0, completed: 0 };
    cur.total += 1;
    if (m.status === "completed") cur.completed += 1;
    milestoneStats.set(k, cur);
  }

  return projects.map((p) => ({
    ...p,
    taskCount: taskStats.get(String(p._id))?.total || 0,
    completedTaskCount: taskStats.get(String(p._id))?.completed || 0,
    milestoneCount: milestoneStats.get(String(p._id))?.total || 0,
    completedMilestoneCount: milestoneStats.get(String(p._id))?.completed || 0,
  }));
}

export async function getProjectDetail(projectRef: string) {
  const projectDoc = await resolveProject(projectRef);
  const project = await Project.findById(projectDoc._id)
    .populate("clientId")
    .lean();

  if (!project) {
    throw new ServiceError("Project not found", 404);
  }

  const [milestones, tasks, deliverables, approvals, activity] =
    await Promise.all([
      Milestone.find({ projectId: project._id }).sort({ order: 1, deadline: 1 }).lean(),
      Task.find({ projectId: project._id })
        .populate("milestoneId", "title")
        .sort({ createdAt: -1 })
        .lean(),
      Deliverable.find({ projectId: project._id })
        .sort({ submittedAt: -1 })
        .lean(),
      Approval.find({ projectId: project._id })
        .sort({ requestedAt: -1 })
        .lean(),
      ActivityLog.find({ projectId: project._id })
        .sort({ createdAt: -1 })
        .limit(30)
        .lean(),
    ]);

  return {
    project,
    milestones,
    tasks,
    deliverables,
    approvals,
    activity,
  };
}

export async function createProject(
  input: {
    name: string;
    description?: string;
    clientId?: string;
    clientName?: string;
    status?: ProjectStatus;
    startDate?: string | Date;
    deadline: string | Date;
    budget?: number;
    currency?: string;
    assignedMembers?: string[];
  },
  actor: ActorContext
) {
  const clientRef = input.clientId || input.clientName;
  if (!clientRef) {
    throw new ServiceError("Either clientId or clientName is required", 400);
  }

  const client = await resolveClient(clientRef, {
    autoCreate: Boolean(input.clientName && !input.clientId),
    actor,
  });

  const parsedDeadline = new Date(input.deadline);
  if (Number.isNaN(parsedDeadline.getTime())) {
    throw new ServiceError("Invalid project deadline date", 400);
  }

  const parsedStart = input.startDate ? new Date(input.startDate) : new Date();
  if (Number.isNaN(parsedStart.getTime())) {
    throw new ServiceError("Invalid project startDate", 400);
  }

  const project = await Project.create({
    name: input.name.trim(),
    description: input.description?.trim() || "",
    clientId: client._id,
    status: input.status || "active",
    startDate: parsedStart,
    deadline: parsedDeadline,
    budget: Number(input.budget ?? 0),
    currency: input.currency || "INR",
    assignedMembers: input.assignedMembers || ["Lohitha Rompicherla"],
    completionPercentage: 0,
    createdBy:
      actor.userId && mongoose.isValidObjectId(actor.userId)
        ? new mongoose.Types.ObjectId(actor.userId)
        : undefined,
  });

  await logActivity({
    projectId: project._id,
    entityType: "project",
    entityId: String(project._id),
    action: "project_created",
    summary: `Created project "${project.name}" for ${client.company}`,
    actor,
    metadata: {
      budget: project.budget,
      currency: project.currency,
      deadline: project.deadline,
    },
  });

  return Project.findById(project._id).populate("clientId", "name company email").lean();
}

export async function updateProject(
  projectRef: string,
  input: Partial<{
    name: string;
    description: string;
    clientId: string;
    status: ProjectStatus;
    startDate: string | Date;
    deadline: string | Date;
    budget: number;
    currency: string;
    assignedMembers: string[];
    completionPercentage: number;
    portalEnabled: boolean;
  }>,
  actor: ActorContext
) {
  const existing = await resolveProject(projectRef);

  const updates: Record<string, unknown> = {};
  if (input.name !== undefined) updates.name = input.name.trim();
  if (input.description !== undefined)
    updates.description = input.description.trim();
  if (input.clientId !== undefined) {
    const client = await resolveClient(input.clientId);
    updates.clientId = client._id;
  }
  if (input.status !== undefined) {
    updates.status = input.status;
    if (input.status === "completed" && input.completionPercentage === undefined) {
      updates.completionPercentage = 100;
    }
  }
  if (input.startDate !== undefined) {
    const d = new Date(input.startDate);
    if (Number.isNaN(d.getTime())) throw new ServiceError("Invalid startDate", 400);
    updates.startDate = d;
  }
  if (input.deadline !== undefined) {
    const d = new Date(input.deadline);
    if (Number.isNaN(d.getTime())) throw new ServiceError("Invalid deadline", 400);
    updates.deadline = d;
  }
  if (input.budget !== undefined) updates.budget = Number(input.budget);
  if (input.currency !== undefined) updates.currency = input.currency;
  if (input.assignedMembers !== undefined)
    updates.assignedMembers = input.assignedMembers;
  if (input.completionPercentage !== undefined)
    updates.completionPercentage = Math.max(
      0,
      Math.min(100, Number(input.completionPercentage))
    );
  if (input.portalEnabled !== undefined)
    updates.portalEnabled = input.portalEnabled;

  const updated = await Project.findByIdAndUpdate(
    existing._id,
    { $set: updates },
    { new: true, runValidators: true }
  ).populate("clientId", "name company email");

  await logActivity({
    projectId: existing._id,
    entityType: "project",
    entityId: String(existing._id),
    action: "project_updated",
    summary: `Updated project "${updated?.name || existing.name}"${
      input.status ? ` (status: ${input.status})` : ""
    }`,
    actor,
    metadata: updates,
  });

  return updated;
}

export async function deleteOrArchiveProject(
  id: string,
  hardDelete: boolean,
  actor: ActorContext
) {
  if (!mongoose.isValidObjectId(id)) {
    throw new ServiceError("Invalid project ID", 400);
  }
  const project = await Project.findById(id);
  if (!project) {
    throw new ServiceError("Project not found", 404);
  }

  if (hardDelete) {
    await Promise.all([
      Task.deleteMany({ projectId: project._id }),
      Milestone.deleteMany({ projectId: project._id }),
      Deliverable.deleteMany({ projectId: project._id }),
      Approval.deleteMany({ projectId: project._id }),
      Project.findByIdAndDelete(project._id),
    ]);

    await logActivity({
      entityType: "project",
      entityId: String(project._id),
      action: "project_deleted",
      summary: `Deleted project "${project.name}"`,
      actor,
    });

    return { deleted: true, id: String(project._id) };
  }

  project.status = "archived";
  await project.save();

  await logActivity({
    projectId: project._id,
    entityType: "project",
    entityId: String(project._id),
    action: "project_archived",
    summary: `Archived project "${project.name}"`,
    actor,
  });

  return { archived: true, project };
}

export async function rotateProjectPortalToken(
  id: string,
  portalEnabled: boolean | undefined,
  actor: ActorContext
) {
  if (!mongoose.isValidObjectId(id)) {
    throw new ServiceError("Invalid project ID", 400);
  }
  const project = await Project.findById(id);
  if (!project) {
    throw new ServiceError("Project not found", 404);
  }

  project.portalToken = `rd_portal_${crypto.randomBytes(16).toString("hex")}`;
  if (portalEnabled !== undefined) {
    project.portalEnabled = portalEnabled;
  }
  await project.save();

  await logActivity({
    projectId: project._id,
    entityType: "project",
    entityId: String(project._id),
    action: "portal_token_rotated",
    summary: `Regenerated client approval portal link for "${project.name}"`,
    actor,
  });

  return project;
}
