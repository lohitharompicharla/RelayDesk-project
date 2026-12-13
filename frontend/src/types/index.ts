export interface User {
  id: string;
  name: string;
  email: string;
  role: "owner" | "admin" | "member";
  agencyName: string;
  title: string;
  avatarColor: string;
}

export interface Client {
  _id: string;
  name: string;
  company: string;
  email: string;
  phone?: string;
  industry?: string;
  website?: string;
  notes?: string;
  status: "active" | "inactive";
  createdAt: string;
  stats?: {
    totalProjects: number;
    activeProjects: number;
    totalBudget: number;
  };
}

export type ProjectStatus =
  | "planning"
  | "active"
  | "in_review"
  | "completed"
  | "archived";

export interface Project {
  _id: string;
  name: string;
  description: string;
  clientId:
    | string
    | {
        _id: string;
        name: string;
        company: string;
        email: string;
      };
  status: ProjectStatus;
  startDate: string;
  deadline: string;
  budget: number;
  currency: string;
  assignedMembers: string[];
  completionPercentage: number;
  portalToken: string;
  portalEnabled: boolean;
  taskCount?: number;
  completedTaskCount?: number;
  milestoneCount?: number;
  completedMilestoneCount?: number;
  createdAt: string;
  updatedAt: string;
}

export type MilestoneStatus = "pending" | "in_progress" | "completed";

export interface Milestone {
  _id: string;
  projectId: string | { _id: string; name: string; status?: string; deadline?: string };
  title: string;
  description: string;
  deadline?: string;
  status: MilestoneStatus;
  order: number;
  completedAt?: string;
  taskCount?: number;
  completedTaskCount?: number;
}

export type TaskStatus = "To Do" | "In Progress" | "In Review" | "Completed";
export type TaskPriority = "low" | "medium" | "high" | "urgent";

export interface Task {
  _id: string;
  projectId: string | { _id: string; name: string; status?: string };
  milestoneId?: string | { _id: string; title: string };
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  assignee: string;
  deadline?: string;
  order: number;
  createdAt: string;
}

export interface Deliverable {
  _id: string;
  projectId: string | { _id: string; name: string };
  milestoneId?: string | { _id: string; title: string };
  title: string;
  description: string;
  linkUrl?: string;
  type: "client_update" | "design" | "code" | "document" | "deployment";
  status: "draft" | "pending_approval" | "approved" | "changes_requested";
  submittedBy: string;
  submittedAt: string;
}

export interface Approval {
  _id: string;
  projectId:
    | string
    | {
        _id: string;
        name: string;
        portalToken?: string;
        portalEnabled?: boolean;
        clientId?: { name: string; company: string; email: string };
      };
  deliverableId?: {
    _id: string;
    title: string;
    description: string;
    linkUrl?: string;
    type: string;
    status: string;
  };
  title: string;
  summary: string;
  status: "pending" | "approved" | "changes_requested";
  requestedBy: string;
  requestedAt: string;
  decidedBy?: string;
  decidedAt?: string;
  clientComment?: string;
}

export interface ActivityLog {
  _id: string;
  projectId?: { _id: string; name: string } | string;
  entityType: string;
  entityId?: string;
  action: string;
  summary: string;
  actorName: string;
  actorSource: "web" | "mcp" | "client_portal" | "system";
  createdAt: string;
}

export interface DashboardOverview {
  metrics: {
    totalProjects: number;
    activeProjects: number;
    completedProjects: number;
    overdueTasks: number;
    pendingApprovals: number;
    totalClients: number;
    totalTasks: number;
    completedTasks: number;
  };
  taskStatusCounts: Record<TaskStatus, number>;
  projectProgress: Array<{
    id: string;
    name: string;
    client: string;
    completionPercentage: number;
    status: ProjectStatus;
    deadline: string;
    budget: number;
    currency: string;
  }>;
  upcomingDeadlines: Project[];
  overdueTaskList: Task[];
  pendingApprovalList: Approval[];
  upcomingMilestones: Milestone[];
  recentActivity: ActivityLog[];
}
