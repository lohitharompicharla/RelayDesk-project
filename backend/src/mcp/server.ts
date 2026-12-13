import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import type { IUser } from "../models/User.js";
import type { ActorContext } from "../services/activityService.js";
import { createClient, ServiceError } from "../services/clientService.js";
import {
  createProject,
  getProjectDetail,
  listProjects,
  updateProject,
} from "../services/projectService.js";
import { createMilestone } from "../services/milestoneService.js";
import { createTask, listTasks, updateTask } from "../services/taskService.js";
import {
  createClientUpdate,
  recordApprovalDecision,
  submitForApproval,
} from "../services/approvalService.js";

function okResult(message: string, data: unknown) {
  return {
    content: [
      {
        type: "text" as const,
        text: JSON.stringify({ success: true, message, data }, null, 2),
      },
    ],
  };
}

function errorResult(error: unknown) {
  const message =
    error instanceof ServiceError
      ? error.message
      : error instanceof Error
        ? error.message
        : "Unexpected MCP tool error";
  return {
    isError: true,
    content: [
      {
        type: "text" as const,
        text: JSON.stringify({ success: false, error: message }, null, 2),
      },
    ],
  };
}

export function createRelayDeskMcpServer(user: IUser): McpServer {
  const server = new McpServer({
    name: "RelayDesk MCP Server",
    version: "1.0.0",
  });

  const mcpActor: ActorContext = {
    name: `${user.name} (via Claude MCP)`,
    source: "mcp",
    userId: String(user._id),
  };

  // 1. create_client
  server.registerTool(
    "create_client",
    {
      title: "Create Client",
      description:
        "Create a new agency client record in RelayDesk with contact details and company information.",
      inputSchema: z.object({
        name: z.string().min(2).describe("Primary client contact name"),
        company: z.string().min(2).describe("Client company or organization name"),
        email: z.string().email().describe("Client contact email address"),
        phone: z.string().optional().describe("Client phone number"),
        industry: z.string().optional().describe("Client industry sector"),
        website: z.string().optional().describe("Client website URL"),
        notes: z.string().optional().describe("Account notes or preferences"),
      }),
    },
    async (args) => {
      try {
        const client = await createClient(args, mcpActor);
        return okResult(
          `Created client "${client.company}" (ID: ${String(client._id)})`,
          {
            clientId: String(client._id),
            name: client.name,
            company: client.company,
            email: client.email,
            status: client.status,
          }
        );
      } catch (err) {
        return errorResult(err);
      }
    }
  );

  // 2. create_project
  server.registerTool(
    "create_project",
    {
      title: "Create Project",
      description:
        "Create a new client project in RelayDesk. Accepts either clientId or clientName (auto-creating the client if clientName is new).",
      inputSchema: z.object({
        name: z.string().min(2).describe("Project name"),
        description: z.string().optional().describe("Project scope and summary"),
        clientId: z.string().optional().describe("Existing MongoDB Client ID"),
        clientName: z
          .string()
          .optional()
          .describe("Client company or contact name (used if clientId is omitted)"),
        deadline: z
          .string()
          .describe("Project deadline in ISO-8601 format (e.g. 2027-01-15)"),
        startDate: z
          .string()
          .optional()
          .describe("Project start date in ISO-8601 format"),
        budget: z.number().min(0).optional().describe("Project budget amount"),
        currency: z
          .string()
          .optional()
          .describe("3-letter currency code (default: INR)"),
        status: z
          .enum(["planning", "active", "in_review", "completed", "archived"])
          .optional()
          .describe("Initial project status (default: active)"),
        assignedMembers: z
          .array(z.string())
          .optional()
          .describe("Team member names assigned to the project"),
      }),
    },
    async (args) => {
      try {
        const project = await createProject(args, mcpActor);
        return okResult(
          `Created project "${project?.name}" (ID: ${String(project?._id)})`,
          {
            projectId: String(project?._id),
            name: project?.name,
            status: project?.status,
            budget: project?.budget,
            currency: project?.currency,
            deadline: project?.deadline,
            client: project?.clientId,
            portalToken: project?.portalToken,
          }
        );
      } catch (err) {
        return errorResult(err);
      }
    }
  );

  // 3. list_projects
  server.registerTool(
    "list_projects",
    {
      title: "List Projects",
      description:
        "List projects in RelayDesk with optional status, clientId, or search filters.",
      inputSchema: z.object({
        status: z
          .enum(["all", "planning", "active", "in_review", "completed", "archived"])
          .optional()
          .describe("Filter by project status"),
        clientId: z.string().optional().describe("Filter by MongoDB Client ID"),
        search: z.string().optional().describe("Search by project name or description"),
      }),
    },
    async (args) => {
      try {
        const projects = await listProjects(args);
        return okResult(`Found ${projects.length} project(s)`, {
          count: projects.length,
          projects: projects.map((p) => ({
            projectId: String(p._id),
            name: p.name,
            status: p.status,
            completionPercentage: p.completionPercentage,
            budget: p.budget,
            currency: p.currency,
            deadline: p.deadline,
            client: p.clientId,
            taskCount: p.taskCount,
            completedTaskCount: p.completedTaskCount,
            milestoneCount: p.milestoneCount,
            completedMilestoneCount: p.completedMilestoneCount,
          })),
        });
      } catch (err) {
        return errorResult(err);
      }
    }
  );

  // 4. update_project
  server.registerTool(
    "update_project",
    {
      title: "Update Project",
      description:
        "Update an existing project's status, deadline, budget, description, or assigned members.",
      inputSchema: z.object({
        projectId: z
          .string()
          .describe("Project ID or exact project name to update"),
        name: z.string().min(2).optional().describe("Updated project name"),
        description: z.string().optional().describe("Updated project description"),
        status: z
          .enum(["planning", "active", "in_review", "completed", "archived"])
          .optional()
          .describe("Updated project status"),
        deadline: z.string().optional().describe("Updated ISO-8601 deadline"),
        budget: z.number().min(0).optional().describe("Updated budget amount"),
        assignedMembers: z
          .array(z.string())
          .optional()
          .describe("Updated assigned team members"),
        completionPercentage: z
          .number()
          .min(0)
          .max(100)
          .optional()
          .describe("Manual completion percentage override (0-100)"),
      }),
    },
    async ({ projectId, ...updates }) => {
      try {
        const project = await updateProject(projectId, updates, mcpActor);
        return okResult(`Updated project "${project?.name}"`, {
          projectId: String(project?._id),
          name: project?.name,
          status: project?.status,
          completionPercentage: project?.completionPercentage,
          deadline: project?.deadline,
          budget: project?.budget,
        });
      } catch (err) {
        return errorResult(err);
      }
    }
  );

  // 5. create_milestone
  server.registerTool(
    "create_milestone",
    {
      title: "Create Milestone",
      description:
        "Create a project milestone in RelayDesk linked to a project by projectId or projectName.",
      inputSchema: z.object({
        projectId: z.string().optional().describe("Target Project ID"),
        projectName: z
          .string()
          .optional()
          .describe("Target Project name (used if projectId is omitted)"),
        title: z.string().min(2).describe("Milestone title"),
        description: z.string().optional().describe("Milestone deliverables scope"),
        deadline: z.string().optional().describe("Milestone deadline (ISO-8601)"),
        status: z
          .enum(["pending", "in_progress", "completed"])
          .optional()
          .describe("Milestone status (default: pending)"),
        order: z.number().optional().describe("Sequence order within project"),
      }),
    },
    async (args) => {
      try {
        const milestone = await createMilestone(args, mcpActor);
        return okResult(
          `Created milestone "${milestone.title}" (ID: ${String(milestone._id)})`,
          {
            milestoneId: String(milestone._id),
            projectId: String(milestone.projectId),
            title: milestone.title,
            status: milestone.status,
            deadline: milestone.deadline,
            order: milestone.order,
          }
        );
      } catch (err) {
        return errorResult(err);
      }
    }
  );

  // 6. create_task
  server.registerTool(
    "create_task",
    {
      title: "Create Task",
      description:
        "Create a task under a project (and optionally a milestone) with priority, assignee, status, and deadline.",
      inputSchema: z.object({
        projectId: z.string().optional().describe("Target Project ID"),
        projectName: z
          .string()
          .optional()
          .describe("Target Project name (used if projectId is omitted)"),
        milestoneId: z.string().optional().describe("Optional Milestone ID"),
        milestoneTitle: z
          .string()
          .optional()
          .describe("Optional Milestone title within the project"),
        title: z.string().min(2).describe("Task title"),
        description: z.string().optional().describe("Detailed task instructions"),
        status: z
          .enum(["To Do", "In Progress", "In Review", "Completed"])
          .optional()
          .describe("Task Kanban status (default: To Do)"),
        priority: z
          .enum(["low", "medium", "high", "urgent"])
          .optional()
          .describe("Task priority (default: medium)"),
        assignee: z.string().optional().describe("Assignee name"),
        deadline: z.string().optional().describe("Task deadline (ISO-8601)"),
      }),
    },
    async (args) => {
      try {
        const task = await createTask(args, mcpActor);
        return okResult(
          `Created task "${task?.title}" (ID: ${String(task?._id)})`,
          {
            taskId: String(task?._id),
            projectId: String(task?.projectId),
            milestone: task?.milestoneId,
            title: task?.title,
            status: task?.status,
            priority: task?.priority,
            assignee: task?.assignee,
            deadline: task?.deadline,
          }
        );
      } catch (err) {
        return errorResult(err);
      }
    }
  );

  // 7. list_tasks
  server.registerTool(
    "list_tasks",
    {
      title: "List Tasks",
      description:
        "List tasks from RelayDesk filtered by projectId, milestoneId, status, priority, assignee, or search text.",
      inputSchema: z.object({
        projectId: z.string().optional().describe("Filter by Project ID"),
        milestoneId: z.string().optional().describe("Filter by Milestone ID"),
        status: z
          .enum(["all", "To Do", "In Progress", "In Review", "Completed"])
          .optional()
          .describe("Filter by Kanban status"),
        priority: z
          .enum(["all", "low", "medium", "high", "urgent"])
          .optional()
          .describe("Filter by priority"),
        assignee: z.string().optional().describe("Filter by assignee name"),
        search: z.string().optional().describe("Search task title or description"),
      }),
    },
    async (args) => {
      try {
        const tasks = await listTasks(args);
        return okResult(`Found ${tasks.length} task(s)`, {
          count: tasks.length,
          tasks: tasks.map((t) => ({
            taskId: String(t._id),
            title: t.title,
            status: t.status,
            priority: t.priority,
            assignee: t.assignee,
            deadline: t.deadline,
            project: t.projectId,
            milestone: t.milestoneId,
          })),
        });
      } catch (err) {
        return errorResult(err);
      }
    }
  );

  // 8. update_task
  server.registerTool(
    "update_task",
    {
      title: "Update Task",
      description:
        "Update an existing task's status, deadline, priority, assignee, title, or milestone in RelayDesk.",
      inputSchema: z.object({
        taskId: z.string().describe("MongoDB Task ID to update"),
        title: z.string().min(2).optional().describe("Updated task title"),
        description: z.string().optional().describe("Updated task description"),
        status: z
          .enum(["To Do", "In Progress", "In Review", "Completed"])
          .optional()
          .describe("Updated Kanban status"),
        priority: z
          .enum(["low", "medium", "high", "urgent"])
          .optional()
          .describe("Updated priority"),
        assignee: z.string().optional().describe("Updated assignee"),
        deadline: z
          .string()
          .nullable()
          .optional()
          .describe("Updated ISO-8601 deadline (or null to clear)"),
        milestoneId: z
          .string()
          .nullable()
          .optional()
          .describe("Updated Milestone ID (or null to unlink)"),
      }),
    },
    async ({ taskId, ...updates }) => {
      try {
        const task = await updateTask(taskId, updates, mcpActor);
        return okResult(`Updated task "${task?.title}"`, {
          taskId: String(task?._id),
          title: task?.title,
          status: task?.status,
          priority: task?.priority,
          assignee: task?.assignee,
          deadline: task?.deadline,
        });
      } catch (err) {
        return errorResult(err);
      }
    }
  );

  // 9. create_client_update
  server.registerTool(
    "create_client_update",
    {
      title: "Create Client Update",
      description:
        "Prepare and store a structured client progress update or deliverable summary for a project.",
      inputSchema: z.object({
        projectId: z.string().optional().describe("Target Project ID"),
        projectName: z
          .string()
          .optional()
          .describe("Target Project name (used if projectId is omitted)"),
        milestoneId: z.string().optional().describe("Optional Milestone ID"),
        title: z.string().min(2).describe("Client update or deliverable headline"),
        summary: z
          .string()
          .min(2)
          .describe("Clear client-facing progress summary and next steps"),
        linkUrl: z.string().optional().describe("Optional preview or Figma/staging URL"),
        type: z
          .enum(["client_update", "design", "code", "document", "deployment"])
          .optional()
          .describe("Deliverable type (default: client_update)"),
      }),
    },
    async (args) => {
      try {
        const deliverable = await createClientUpdate(args, mcpActor);
        return okResult(
          `Saved client update "${deliverable.title}" (ID: ${String(deliverable._id)})`,
          {
            deliverableId: String(deliverable._id),
            projectId: String(deliverable.projectId),
            title: deliverable.title,
            description: deliverable.description,
            type: deliverable.type,
            status: deliverable.status,
            submittedAt: deliverable.submittedAt,
          }
        );
      } catch (err) {
        return errorResult(err);
      }
    }
  );

  // 10. submit_for_approval
  server.registerTool(
    "submit_for_approval",
    {
      title: "Submit for Client Approval",
      description:
        "Submit a deliverable or milestone package for client sign-off, creating an approval request visible in the Client Approval Portal.",
      inputSchema: z.object({
        projectId: z.string().optional().describe("Target Project ID"),
        projectName: z
          .string()
          .optional()
          .describe("Target Project name (used if projectId is omitted)"),
        deliverableId: z
          .string()
          .optional()
          .describe("Optional existing Deliverable ID to attach"),
        title: z.string().min(2).describe("Approval request title"),
        summary: z
          .string()
          .optional()
          .describe("Context and what the client should review"),
        linkUrl: z.string().optional().describe("Optional preview URL"),
      }),
    },
    async (args) => {
      try {
        const approval = await submitForApproval(args, mcpActor);
        return okResult(
          `Submitted "${approval?.title}" for client approval (ID: ${String(approval?._id)})`,
          {
            approvalId: String(approval?._id),
            title: approval?.title,
            status: approval?.status,
            project: approval?.projectId,
            deliverable: approval?.deliverableId,
          }
        );
      } catch (err) {
        return errorResult(err);
      }
    }
  );

  // 11. record_approval
  server.registerTool(
    "record_approval",
    {
      title: "Record Client Approval Decision",
      description:
        "Record a client's approval or revision request decision on an existing approval request.",
      inputSchema: z.object({
        approvalId: z.string().describe("MongoDB Approval ID"),
        decision: z
          .enum(["approved", "changes_requested"])
          .describe("Approval decision"),
        decidedBy: z
          .string()
          .optional()
          .describe("Name of client contact who gave the decision"),
        clientComment: z
          .string()
          .optional()
          .describe("Client feedback or revision instructions"),
      }),
    },
    async (args) => {
      try {
        const approval = await recordApprovalDecision(args, mcpActor);
        return okResult(
          `Recorded decision "${approval?.status}" for "${approval?.title}"`,
          {
            approvalId: String(approval?._id),
            status: approval?.status,
            decidedBy: approval?.decidedBy,
            decidedAt: approval?.decidedAt,
            clientComment: approval?.clientComment,
          }
        );
      } catch (err) {
        return errorResult(err);
      }
    }
  );

  // 12. get_project_summary
  server.registerTool(
    "get_project_summary",
    {
      title: "Get Project Summary",
      description:
        "Retrieve the live, authoritative summary of a project from MongoDB including client, completion percentage, milestones, all tasks with statuses/deadlines, overdue tasks, client updates, pending approvals, and recent activity.",
      inputSchema: z.object({
        projectId: z
          .string()
          .optional()
          .describe("Project ID or project name to inspect"),
        projectName: z
          .string()
          .optional()
          .describe("Project name (used if projectId is omitted)"),
      }),
    },
    async ({ projectId, projectName }) => {
      try {
        const ref = projectId || projectName;
        if (!ref) {
          throw new ServiceError("Either projectId or projectName is required", 400);
        }
        const detail = await getProjectDetail(ref);
        const now = new Date();
        const overdueTasks = detail.tasks.filter(
          (t) =>
            t.status !== "Completed" &&
            t.deadline &&
            new Date(t.deadline) < now
        );

        return okResult(
          `Retrieved live summary for "${detail.project.name}"`,
          {
            project: {
              projectId: String(detail.project._id),
              name: detail.project.name,
              description: detail.project.description,
              status: detail.project.status,
              completionPercentage: detail.project.completionPercentage,
              budget: detail.project.budget,
              currency: detail.project.currency,
              startDate: detail.project.startDate,
              deadline: detail.project.deadline,
              assignedMembers: detail.project.assignedMembers,
              portalToken: detail.project.portalToken,
              client: detail.project.clientId,
            },
            milestones: detail.milestones.map((m) => ({
              milestoneId: String(m._id),
              title: m.title,
              status: m.status,
              deadline: m.deadline,
              order: m.order,
            })),
            taskStats: {
              total: detail.tasks.length,
              toDo: detail.tasks.filter((t) => t.status === "To Do").length,
              inProgress: detail.tasks.filter((t) => t.status === "In Progress")
                .length,
              inReview: detail.tasks.filter((t) => t.status === "In Review")
                .length,
              completed: detail.tasks.filter((t) => t.status === "Completed")
                .length,
              overdue: overdueTasks.length,
            },
            tasks: detail.tasks.map((t) => ({
              taskId: String(t._id),
              title: t.title,
              status: t.status,
              priority: t.priority,
              assignee: t.assignee,
              deadline: t.deadline,
              milestone: t.milestoneId,
            })),
            deliverables: detail.deliverables.map((d) => ({
              deliverableId: String(d._id),
              title: d.title,
              type: d.type,
              status: d.status,
              submittedAt: d.submittedAt,
            })),
            approvals: detail.approvals.map((a) => ({
              approvalId: String(a._id),
              title: a.title,
              status: a.status,
              requestedAt: a.requestedAt,
              decidedAt: a.decidedAt,
            })),
            recentActivity: detail.activity.slice(0, 10).map((a) => ({
              action: a.action,
              summary: a.summary,
              actorName: a.actorName,
              actorSource: a.actorSource,
              createdAt: a.createdAt,
            })),
          }
        );
      } catch (err) {
        return errorResult(err);
      }
    }
  );

  return server;
}
