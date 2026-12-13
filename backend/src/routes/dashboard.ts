import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import { Project } from "../models/Project.js";
import { Task } from "../models/Task.js";
import { Approval } from "../models/Approval.js";
import { Milestone } from "../models/Milestone.js";
import { ActivityLog } from "../models/ActivityLog.js";
import { Client } from "../models/Client.js";

const router = Router();
router.use(requireAuth);

router.get("/overview", async (_req, res) => {
  const now = new Date();
  const in14Days = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000);

  const [
    projects,
    overdueTasks,
    pendingApprovals,
    upcomingMilestones,
    recentActivity,
    totalClients,
    allTasks,
  ] = await Promise.all([
    Project.find({ status: { $ne: "archived" } })
      .populate("clientId", "name company")
      .sort({ deadline: 1 })
      .lean(),
    Task.find({
      status: { $ne: "Completed" },
      deadline: { $lt: now },
    })
      .populate("projectId", "name")
      .sort({ deadline: 1 })
      .limit(10)
      .lean(),
    Approval.find({ status: "pending" })
      .populate({
        path: "projectId",
        select: "name clientId",
        populate: { path: "clientId", select: "company" },
      })
      .sort({ requestedAt: -1 })
      .limit(8)
      .lean(),
    Milestone.find({
      status: { $ne: "completed" },
      deadline: { $gte: now, $lte: in14Days },
    })
      .populate("projectId", "name")
      .sort({ deadline: 1 })
      .limit(8)
      .lean(),
    ActivityLog.find({})
      .populate("projectId", "name")
      .sort({ createdAt: -1 })
      .limit(12)
      .lean(),
    Client.countDocuments({ status: "active" }),
    Task.find({}, "status projectId").lean(),
  ]);

  const totalProjects = projects.length;
  const activeProjects = projects.filter(
    (p) => p.status === "active" || p.status === "in_review" || p.status === "planning"
  ).length;
  const completedProjects = projects.filter(
    (p) => p.status === "completed"
  ).length;

  const upcomingDeadlines = projects
    .filter((p) => p.status !== "completed" && new Date(p.deadline) >= now)
    .slice(0, 6);

  const taskStatusCounts = {
    "To Do": 0,
    "In Progress": 0,
    "In Review": 0,
    Completed: 0,
  };
  for (const t of allTasks) {
    if (t.status in taskStatusCounts) {
      taskStatusCounts[t.status as keyof typeof taskStatusCounts] += 1;
    }
  }

  const projectProgress = projects.slice(0, 8).map((p) => ({
    id: String(p._id),
    name: p.name,
    client:
      (p.clientId as unknown as { company?: string })?.company || "Client",
    completionPercentage: p.completionPercentage,
    status: p.status,
    deadline: p.deadline,
    budget: p.budget,
    currency: p.currency,
  }));

  res.json({
    metrics: {
      totalProjects,
      activeProjects,
      completedProjects,
      overdueTasks: overdueTasks.length,
      pendingApprovals: pendingApprovals.length,
      totalClients,
      totalTasks: allTasks.length,
      completedTasks: taskStatusCounts.Completed,
    },
    taskStatusCounts,
    projectProgress,
    upcomingDeadlines,
    overdueTaskList: overdueTasks,
    pendingApprovalList: pendingApprovals,
    upcomingMilestones,
    recentActivity,
  });
});

export default router;
