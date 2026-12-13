import mongoose from "mongoose";
import { Milestone, type MilestoneStatus } from "../models/Milestone.js";
import { Task } from "../models/Task.js";
import { logActivity, type ActorContext } from "./activityService.js";
import { ServiceError } from "./clientService.js";
import { recalculateProjectProgress, resolveProject } from "./projectService.js";

export async function listMilestones(filters?: {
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

  const milestones = await Milestone.find(query)
    .populate("projectId", "name status deadline")
    .sort({ order: 1, deadline: 1, createdAt: 1 })
    .lean();

  const milestoneIds = milestones.map((m) => m._id);
  const tasks = await Task.find(
    { milestoneId: { $in: milestoneIds } },
    "milestoneId status"
  ).lean();

  const stats = new Map<string, { total: number; completed: number }>();
  for (const t of tasks) {
    if (!t.milestoneId) continue;
    const key = String(t.milestoneId);
    const cur = stats.get(key) || { total: 0, completed: 0 };
    cur.total += 1;
    if (t.status === "Completed") cur.completed += 1;
    stats.set(key, cur);
  }

  return milestones.map((m) => ({
    ...m,
    taskCount: stats.get(String(m._id))?.total || 0,
    completedTaskCount: stats.get(String(m._id))?.completed || 0,
  }));
}

export async function createMilestone(
  input: {
    projectId?: string;
    projectName?: string;
    title: string;
    description?: string;
    deadline?: string | Date;
    status?: MilestoneStatus;
    order?: number;
  },
  actor: ActorContext
) {
  const projectRef = input.projectId || input.projectName;
  if (!projectRef) {
    throw new ServiceError("projectId or projectName is required", 400);
  }
  const project = await resolveProject(projectRef);

  let parsedDeadline: Date | undefined;
  if (input.deadline) {
    parsedDeadline = new Date(input.deadline);
    if (Number.isNaN(parsedDeadline.getTime())) {
      throw new ServiceError("Invalid milestone deadline date", 400);
    }
  }

  const count = await Milestone.countDocuments({ projectId: project._id });
  const milestone = await Milestone.create({
    projectId: project._id,
    title: input.title.trim(),
    description: input.description?.trim() || "",
    deadline: parsedDeadline,
    status: input.status || "pending",
    order: input.order ?? count + 1,
    completedAt: input.status === "completed" ? new Date() : undefined,
  });

  await recalculateProjectProgress(project._id);

  await logActivity({
    projectId: project._id,
    entityType: "milestone",
    entityId: String(milestone._id),
    action: "milestone_created",
    summary: `Created milestone "${milestone.title}" in "${project.name}"`,
    actor,
  });

  return milestone;
}

export async function updateMilestone(
  id: string,
  input: Partial<{
    title: string;
    description: string;
    deadline: string | Date | null;
    status: MilestoneStatus;
    order: number;
  }>,
  actor: ActorContext
) {
  if (!mongoose.isValidObjectId(id)) {
    throw new ServiceError("Invalid milestone ID", 400);
  }
  const existing = await Milestone.findById(id);
  if (!existing) {
    throw new ServiceError("Milestone not found", 404);
  }

  const updates: Record<string, unknown> = {};
  if (input.title !== undefined) updates.title = input.title.trim();
  if (input.description !== undefined)
    updates.description = input.description.trim();
  if (input.order !== undefined) updates.order = input.order;
  if (input.deadline !== undefined) {
    if (input.deadline === null || input.deadline === "") {
      updates.deadline = undefined;
    } else {
      const d = new Date(input.deadline);
      if (Number.isNaN(d.getTime())) throw new ServiceError("Invalid deadline", 400);
      updates.deadline = d;
    }
  }
  if (input.status !== undefined) {
    updates.status = input.status;
    updates.completedAt = input.status === "completed" ? new Date() : undefined;
  }

  const updated = await Milestone.findByIdAndUpdate(
    id,
    { $set: updates },
    { new: true, runValidators: true }
  );

  await recalculateProjectProgress(existing.projectId);

  await logActivity({
    projectId: existing.projectId,
    entityType: "milestone",
    entityId: String(existing._id),
    action:
      input.status === "completed" ? "milestone_completed" : "milestone_updated",
    summary:
      input.status === "completed"
        ? `Completed milestone "${updated?.title || existing.title}"`
        : `Updated milestone "${updated?.title || existing.title}"`,
    actor,
  });

  return updated;
}

export async function deleteMilestone(id: string, actor: ActorContext) {
  if (!mongoose.isValidObjectId(id)) {
    throw new ServiceError("Invalid milestone ID", 400);
  }
  const milestone = await Milestone.findById(id);
  if (!milestone) {
    throw new ServiceError("Milestone not found", 404);
  }

  await Task.updateMany(
    { milestoneId: milestone._id },
    { $unset: { milestoneId: "" } }
  );
  await Milestone.findByIdAndDelete(id);
  await recalculateProjectProgress(milestone.projectId);

  await logActivity({
    projectId: milestone.projectId,
    entityType: "milestone",
    entityId: String(milestone._id),
    action: "milestone_deleted",
    summary: `Deleted milestone "${milestone.title}"`,
    actor,
  });

  return { deleted: true, id };
}
