import mongoose from "mongoose";
import { Task, type TaskPriority, type TaskStatus } from "../models/Task.js";
import { Milestone } from "../models/Milestone.js";
import { logActivity, type ActorContext } from "./activityService.js";
import { ServiceError } from "./clientService.js";
import { recalculateProjectProgress, resolveProject } from "./projectService.js";

export async function listTasks(filters?: {
  projectId?: string;
  milestoneId?: string;
  status?: string;
  priority?: string;
  assignee?: string;
  search?: string;
}) {
  const query: Record<string, unknown> = {};
  if (filters?.projectId && mongoose.isValidObjectId(filters.projectId)) {
    query.projectId = new mongoose.Types.ObjectId(filters.projectId);
  }
  if (filters?.milestoneId && mongoose.isValidObjectId(filters.milestoneId)) {
    query.milestoneId = new mongoose.Types.ObjectId(filters.milestoneId);
  }
  if (filters?.status && filters.status !== "all") {
    query.status = filters.status;
  }
  if (filters?.priority && filters.priority !== "all") {
    query.priority = filters.priority;
  }
  if (filters?.assignee && filters.assignee !== "all") {
    query.assignee = new RegExp(filters.assignee.trim(), "i");
  }
  if (filters?.search?.trim()) {
    const rx = new RegExp(filters.search.trim(), "i");
    query.$or = [{ title: rx }, { description: rx }, { assignee: rx }];
  }

  return Task.find(query)
    .populate("projectId", "name status")
    .populate("milestoneId", "title")
    .sort({ order: 1, deadline: 1, createdAt: -1 })
    .lean();
}

async function resolveMilestoneId(
  projectId: mongoose.Types.ObjectId,
  milestoneRef?: string
) {
  if (!milestoneRef?.trim()) return undefined;
  const trimmed = milestoneRef.trim();
  if (mongoose.isValidObjectId(trimmed)) {
    const m = await Milestone.findOne({ _id: trimmed, projectId });
    if (!m) {
      throw new ServiceError(
        `Milestone ${trimmed} not found in target project`,
        404
      );
    }
    return m._id;
  }
  const escaped = trimmed.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const m = await Milestone.findOne({
    projectId,
    title: new RegExp(escaped, "i"),
  });
  if (!m) {
    throw new ServiceError(
      `Milestone "${trimmed}" not found in target project`,
      404
    );
  }
  return m._id;
}

export async function createTask(
  input: {
    projectId?: string;
    projectName?: string;
    milestoneId?: string;
    milestoneTitle?: string;
    title: string;
    description?: string;
    status?: TaskStatus;
    priority?: TaskPriority;
    assignee?: string;
    deadline?: string | Date;
  },
  actor: ActorContext
) {
  const projectRef = input.projectId || input.projectName;
  if (!projectRef) {
    throw new ServiceError("projectId or projectName is required", 400);
  }
  const project = await resolveProject(projectRef);

  const milestoneId = await resolveMilestoneId(
    project._id,
    input.milestoneId || input.milestoneTitle
  );

  let parsedDeadline: Date | undefined;
  if (input.deadline) {
    parsedDeadline = new Date(input.deadline);
    if (Number.isNaN(parsedDeadline.getTime())) {
      throw new ServiceError("Invalid task deadline date", 400);
    }
  }

  const count = await Task.countDocuments({ projectId: project._id });
  const task = await Task.create({
    projectId: project._id,
    milestoneId,
    title: input.title.trim(),
    description: input.description?.trim() || "",
    status: input.status || "To Do",
    priority: input.priority || "medium",
    assignee: input.assignee?.trim() || "Lohitha Rompicherla",
    deadline: parsedDeadline,
    order: count + 1,
  });

  await recalculateProjectProgress(project._id);

  await logActivity({
    projectId: project._id,
    entityType: "task",
    entityId: String(task._id),
    action: "task_created",
    summary: `Created task "${task.title}" (${task.priority}) in "${project.name}"`,
    actor,
    metadata: { status: task.status, priority: task.priority },
  });

  return Task.findById(task._id)
    .populate("projectId", "name status")
    .populate("milestoneId", "title")
    .lean();
}

export async function updateTask(
  taskId: string,
  input: Partial<{
    title: string;
    description: string;
    status: TaskStatus;
    priority: TaskPriority;
    assignee: string;
    deadline: string | Date | null;
    milestoneId: string | null;
    order: number;
  }>,
  actor: ActorContext
) {
  if (!mongoose.isValidObjectId(taskId)) {
    throw new ServiceError("Invalid task ID", 400);
  }
  const existing = await Task.findById(taskId);
  if (!existing) {
    throw new ServiceError("Task not found", 404);
  }

  const updates: Record<string, unknown> = {};
  if (input.title !== undefined) updates.title = input.title.trim();
  if (input.description !== undefined)
    updates.description = input.description.trim();
  if (input.status !== undefined) updates.status = input.status;
  if (input.priority !== undefined) updates.priority = input.priority;
  if (input.assignee !== undefined) updates.assignee = input.assignee.trim();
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
  if (input.milestoneId !== undefined) {
    if (!input.milestoneId) {
      updates.milestoneId = undefined;
    } else {
      updates.milestoneId = await resolveMilestoneId(
        existing.projectId,
        input.milestoneId
      );
    }
  }

  const updated = await Task.findByIdAndUpdate(
    taskId,
    { $set: updates },
    { new: true, runValidators: true }
  )
    .populate("projectId", "name status")
    .populate("milestoneId", "title");

  await recalculateProjectProgress(existing.projectId);

  const changedParts: string[] = [];
  if (input.status && input.status !== existing.status) {
    changedParts.push(`status: ${existing.status} → ${input.status}`);
  }
  if (input.deadline !== undefined) {
    changedParts.push("deadline updated");
  }
  if (input.priority && input.priority !== existing.priority) {
    changedParts.push(`priority: ${input.priority}`);
  }

  await logActivity({
    projectId: existing.projectId,
    entityType: "task",
    entityId: String(existing._id),
    action: "task_updated",
    summary: `Updated task "${updated?.title || existing.title}"${
      changedParts.length ? ` (${changedParts.join(", ")})` : ""
    }`,
    actor,
    metadata: updates,
  });

  return updated;
}

export async function deleteTask(taskId: string, actor: ActorContext) {
  if (!mongoose.isValidObjectId(taskId)) {
    throw new ServiceError("Invalid task ID", 400);
  }
  const task = await Task.findById(taskId);
  if (!task) {
    throw new ServiceError("Task not found", 404);
  }

  await Task.findByIdAndDelete(taskId);
  await recalculateProjectProgress(task.projectId);

  await logActivity({
    projectId: task.projectId,
    entityType: "task",
    entityId: String(task._id),
    action: "task_deleted",
    summary: `Deleted task "${task.title}"`,
    actor,
  });

  return { deleted: true, id: taskId };
}
