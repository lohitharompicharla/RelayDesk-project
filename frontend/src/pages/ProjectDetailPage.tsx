import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Calendar,
  Check,
  Copy,
  ExternalLink,
  IndianRupee,
  Plus,
  RefreshCw,
  Send,
  Shield,
  Users,
} from "lucide-react";
import {
  apiFetch,
  formatCurrency,
  formatDate,
  toInputDate,
} from "../lib/api";
import type {
  ActivityLog,
  Approval,
  Deliverable,
  Milestone,
  Project,
  Task,
  TaskPriority,
  TaskStatus,
} from "../types";
import { StatusBadge } from "../components/StatusBadge";
import { Modal } from "../components/Modal";

interface ProjectDetailResponse {
  project: Project;
  milestones: Milestone[];
  tasks: Task[];
  deliverables: Deliverable[];
  approvals: Approval[];
  activity: ActivityLog[];
}

export function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [data, setData] = useState<ProjectDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<
    "tasks" | "milestones" | "deliverables" | "approvals" | "activity"
  >("tasks");
  const [copiedPortal, setCopiedPortal] = useState(false);

  // Quick Task modal
  const [taskModal, setTaskModal] = useState(false);
  const [taskTitle, setTaskTitle] = useState("");
  const [taskMilestoneId, setTaskMilestoneId] = useState("");
  const [taskPriority, setTaskPriority] = useState<TaskPriority>("medium");
  const [taskAssignee, setTaskAssignee] = useState("Lohitha Rompicherla");
  const [taskDeadline, setTaskDeadline] = useState("");

  // Quick Milestone modal
  const [msModal, setMsModal] = useState(false);
  const [msTitle, setMsTitle] = useState("");
  const [msDesc, setMsDesc] = useState("");
  const [msDeadline, setMsDeadline] = useState("");

  // Quick Approval/Update modal
  const [updateModal, setUpdateModal] = useState(false);
  const [updateTitle, setUpdateTitle] = useState("");
  const [updateSummary, setUpdateSummary] = useState("");
  const [updateLink, setUpdateLink] = useState("");
  const [requestApproval, setRequestApproval] = useState(true);

  const load = async () => {
    if (!id) return;
    try {
      const res = await apiFetch<ProjectDetailResponse>(`/projects/${id}`);
      setData(res);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [id]);

  if (loading) {
    return <div className="h-64 bg-white rounded-2xl border animate-pulse" />;
  }

  if (!data) {
    return (
      <div className="p-8 bg-white rounded-2xl border text-center">
        <p className="text-sm text-slate-600">Project not found.</p>
        <Link
          to="/projects"
          className="inline-block mt-3 text-xs font-semibold text-indigo-600"
        >
          Back to Projects
        </Link>
      </div>
    );
  }

  const { project, milestones, tasks, deliverables, approvals, activity } = data;
  const client =
    typeof project.clientId === "object" ? project.clientId : null;
  const portalUrl = `${window.location.origin}/portal/${project.portalToken}`;

  const copyPortal = () => {
    void navigator.clipboard.writeText(portalUrl);
    setCopiedPortal(true);
    setTimeout(() => setCopiedPortal(false), 2000);
  };

  const togglePortal = async () => {
    await apiFetch(`/projects/${project._id}/portal-token`, {
      method: "POST",
      body: JSON.stringify({ portalEnabled: !project.portalEnabled }),
    });
    await load();
  };

  const changeTaskStatus = async (taskId: string, status: TaskStatus) => {
    await apiFetch(`/tasks/${taskId}`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    });
    await load();
  };

  const toggleMilestone = async (m: Milestone) => {
    const next = m.status === "completed" ? "in_progress" : "completed";
    await apiFetch(`/milestones/${m._id}`, {
      method: "PATCH",
      body: JSON.stringify({ status: next }),
    });
    await load();
  };

  const createQuickTask = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch("/tasks", {
      method: "POST",
      body: JSON.stringify({
        projectId: project._id,
        milestoneId: taskMilestoneId || undefined,
        title: taskTitle,
        priority: taskPriority,
        assignee: taskAssignee,
        deadline: taskDeadline || undefined,
      }),
    });
    setTaskTitle("");
    setTaskDeadline("");
    setTaskModal(false);
    await load();
  };

  const createQuickMilestone = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch("/milestones", {
      method: "POST",
      body: JSON.stringify({
        projectId: project._id,
        title: msTitle,
        description: msDesc,
        deadline: msDeadline || undefined,
      }),
    });
    setMsTitle("");
    setMsDesc("");
    setMsDeadline("");
    setMsModal(false);
    await load();
  };

  const createQuickUpdateOrApproval = async (e: React.FormEvent) => {
    e.preventDefault();
    if (requestApproval) {
      await apiFetch("/approvals", {
        method: "POST",
        body: JSON.stringify({
          projectId: project._id,
          title: updateTitle,
          summary: updateSummary,
          linkUrl: updateLink || undefined,
        }),
      });
    } else {
      await apiFetch("/approvals/deliverables", {
        method: "POST",
        body: JSON.stringify({
          projectId: project._id,
          title: updateTitle,
          summary: updateSummary,
          linkUrl: updateLink || undefined,
          type: "client_update",
        }),
      });
    }
    setUpdateTitle("");
    setUpdateSummary("");
    setUpdateLink("");
    setUpdateModal(false);
    await load();
  };

  return (
    <div className="space-y-6">
      <div>
        <Link
          to="/projects"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-indigo-600 mb-3"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Projects
        </Link>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs">
          <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <span className="text-xs font-semibold text-indigo-600">
                  {client?.company || "Client"}
                </span>
                <StatusBadge value={project.status} />
              </div>
              <h1 className="text-2xl font-bold text-[#0F172A] mt-1">
                {project.name}
              </h1>
              <p className="text-sm text-slate-600 mt-1.5 max-w-2xl">
                {project.description || "No description provided."}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => setTaskModal(true)}
                className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold"
              >
                + Add Task
              </button>
              <button
                onClick={() => setMsModal(true)}
                className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700"
              >
                + Milestone
              </button>
              <button
                onClick={() => setUpdateModal(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-indigo-200 bg-indigo-50/70 hover:bg-indigo-50 text-xs font-semibold text-indigo-700"
              >
                <Send className="w-3.5 h-3.5" />
                Client Update / Approval
              </button>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-4 pt-5 border-t border-slate-100">
            <div>
              <div className="text-xs text-slate-500">Completion</div>
              <div className="mt-1 flex items-center gap-2">
                <span className="text-lg font-bold text-[#0F172A]">
                  {project.completionPercentage}%
                </span>
                <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-indigo-600 rounded-full"
                    style={{ width: `${project.completionPercentage}%` }}
                  />
                </div>
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500 flex items-center gap-1">
                <IndianRupee className="w-3.5 h-3.5" /> Budget
              </div>
              <div className="mt-1 text-lg font-bold text-[#0F172A]">
                {formatCurrency(project.budget, project.currency)}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500 flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5" /> Deadline
              </div>
              <div className="mt-1 text-sm font-semibold text-[#0F172A]">
                {formatDate(project.deadline)}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500 flex items-center gap-1">
                <Users className="w-3.5 h-3.5" /> Team
              </div>
              <div className="mt-1 text-xs font-medium text-slate-700 truncate">
                {project.assignedMembers?.join(", ") || "Unassigned"}
              </div>
            </div>
          </div>

          {/* Client Approval Portal Banner */}
          <div className="mt-5 p-4 rounded-xl bg-slate-50 border border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <Shield className="w-4 h-4 text-indigo-600 mt-0.5 shrink-0" />
              <div>
                <div className="text-xs font-semibold text-[#0F172A]">
                  Client Approval Portal{" "}
                  <span
                    className={`ml-1.5 text-[11px] font-medium ${
                      project.portalEnabled
                        ? "text-emerald-600"
                        : "text-rose-600"
                    }`}
                  >
                    ({project.portalEnabled ? "Active" : "Revoked"})
                  </span>
                </div>
                <div className="text-xs text-slate-500 font-mono truncate max-w-md mt-0.5">
                  {portalUrl}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={copyPortal}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                {copiedPortal ? (
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                {copiedPortal ? "Copied" : "Copy Link"}
              </button>
              <a
                href={`/portal/${project.portalToken}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-50 border border-indigo-200 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
              >
                Open Portal
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
              <button
                onClick={() => void togglePortal()}
                title="Rotate token & toggle access"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs text-slate-600 hover:bg-slate-100"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                {project.portalEnabled ? "Revoke" : "Enable"}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1.5 border-b border-slate-200 pb-2 overflow-x-auto">
        {[
          { id: "tasks", label: `Tasks (${tasks.length})` },
          { id: "milestones", label: `Milestones (${milestones.length})` },
          { id: "deliverables", label: `Updates & Deliverables (${deliverables.length})` },
          { id: "approvals", label: `Approvals (${approvals.length})` },
          { id: "activity", label: `Activity (${activity.length})` },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id as typeof tab)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap ${
              tab === t.id
                ? "bg-indigo-600 text-white"
                : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {tab === "tasks" && (
        <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden">
          {tasks.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              No tasks yet. Add a task above or ask Claude via MCP.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {tasks.map((t) => (
                <div
                  key={t._id}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70"
                >
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-semibold text-[#0F172A]">
                        {t.title}
                      </span>
                      <StatusBadge value={t.priority} />
                      {typeof t.milestoneId === "object" && t.milestoneId && (
                        <span className="text-[11px] px-2 py-0.5 rounded-md bg-slate-100 text-slate-600">
                          {t.milestoneId.title}
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-slate-500 mt-1">
                      Assignee: {t.assignee} • Due:{" "}
                      {t.deadline ? formatDate(t.deadline) : "No deadline"}
                    </div>
                  </div>
                  <select
                    value={t.status}
                    onChange={(e) =>
                      void changeTaskStatus(t._id, e.target.value as TaskStatus)
                    }
                    className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700"
                  >
                    <option value="To Do">To Do</option>
                    <option value="In Progress">In Progress</option>
                    <option value="In Review">In Review</option>
                    <option value="Completed">Completed</option>
                  </select>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === "milestones" && (
        <div className="space-y-3">
          {milestones.length === 0 ? (
            <div className="bg-white rounded-2xl border p-8 text-center text-sm text-slate-500">
              No milestones added yet.
            </div>
          ) : (
            milestones.map((m, idx) => (
              <div
                key={m._id}
                className="bg-white rounded-2xl border border-slate-200/80 p-4 flex items-center justify-between gap-4"
              >
                <div className="flex items-start gap-3">
                  <div className="w-7 h-7 rounded-full bg-indigo-50 text-indigo-700 text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                    {idx + 1}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-[#0F172A]">
                        {m.title}
                      </span>
                      <StatusBadge value={m.status} />
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {m.description || "Milestone deliverable phase"}
                    </p>
                    <div className="text-[11px] text-slate-400 mt-1">
                      Target: {m.deadline ? formatDate(m.deadline) : "TBD"}
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => void toggleMilestone(m)}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 shrink-0"
                >
                  {m.status === "completed" ? "Reopen" : "Mark Complete"}
                </button>
              </div>
            ))
          )}
        </div>
      )}

      {tab === "deliverables" && (
        <div className="space-y-3">
          {deliverables.length === 0 ? (
            <div className="bg-white rounded-2xl border p-8 text-center text-sm text-slate-500">
              No client updates or deliverables yet.
            </div>
          ) : (
            deliverables.map((d) => (
              <div
                key={d._id}
                className="bg-white rounded-2xl border border-slate-200/80 p-5"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-[#0F172A]">{d.title}</h3>
                  <StatusBadge value={d.status} />
                </div>
                <p className="text-xs text-slate-600 mt-2 whitespace-pre-line">
                  {d.description}
                </p>
                <div className="mt-3 flex items-center justify-between text-[11px] text-slate-400">
                  <span>
                    Prepared by {d.submittedBy} • {formatDate(d.submittedAt)}
                  </span>
                  {d.linkUrl && (
                    <a
                      href={d.linkUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-indigo-600 font-semibold hover:underline"
                    >
                      View Link
                    </a>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === "approvals" && (
        <div className="space-y-3">
          {approvals.length === 0 ? (
            <div className="bg-white rounded-2xl border p-8 text-center text-sm text-slate-500">
              No approval requests yet.
            </div>
          ) : (
            approvals.map((a) => (
              <div
                key={a._id}
                className="bg-white rounded-2xl border border-slate-200/80 p-5"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-[#0F172A]">{a.title}</h3>
                  <StatusBadge value={a.status} />
                </div>
                {a.summary && (
                  <p className="text-xs text-slate-600 mt-1.5">{a.summary}</p>
                )}
                {a.clientComment && (
                  <div className="mt-3 p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700">
                    <span className="font-semibold">{a.decidedBy || "Client"}: </span>
                    {a.clientComment}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {tab === "activity" && (
        <div className="bg-white rounded-2xl border border-slate-200/80 divide-y divide-slate-100">
          {activity.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              No activity yet.
            </div>
          ) : (
            activity.map((act) => (
              <div
                key={act._id}
                className="p-4 flex items-center justify-between gap-3"
              >
                <div>
                  <p className="text-xs font-medium text-[#0F172A]">
                    {act.summary}
                  </p>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    {act.actorName} • {new Date(act.createdAt).toLocaleString()}
                  </p>
                </div>
                <StatusBadge value={act.actorSource} />
              </div>
            ))
          )}
        </div>
      )}

      {/* Quick Modals */}
      <Modal
        open={taskModal}
        onClose={() => setTaskModal(false)}
        title="Add Project Task"
      >
        <form onSubmit={createQuickTask} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Task Title *
            </label>
            <input
              type="text"
              required
              value={taskTitle}
              onChange={(e) => setTaskTitle(e.target.value)}
              placeholder="Design responsive hero layout"
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Milestone
              </label>
              <select
                value={taskMilestoneId}
                onChange={(e) => setTaskMilestoneId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
              >
                <option value="">None</option>
                {milestones.map((m) => (
                  <option key={m._id} value={m._id}>
                    {m.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Priority
              </label>
              <select
                value={taskPriority}
                onChange={(e) => setTaskPriority(e.target.value as TaskPriority)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Assignee
              </label>
              <input
                type="text"
                value={taskAssignee}
                onChange={(e) => setTaskAssignee(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Deadline
              </label>
              <input
                type="date"
                value={toInputDate(taskDeadline)}
                onChange={(e) => setTaskDeadline(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setTaskModal(false)}
              className="px-4 py-2 rounded-xl border text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold"
            >
              <Plus className="w-3.5 h-3.5 inline mr-1" />
              Add Task
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={msModal}
        onClose={() => setMsModal(false)}
        title="Add Milestone"
      >
        <form onSubmit={createQuickMilestone} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Milestone Title *
            </label>
            <input
              type="text"
              required
              value={msTitle}
              onChange={(e) => setMsTitle(e.target.value)}
              placeholder="UI/UX Design"
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Target Date
            </label>
            <input
              type="date"
              value={msDeadline}
              onChange={(e) => setMsDeadline(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Description
            </label>
            <textarea
              rows={2}
              value={msDesc}
              onChange={(e) => setMsDesc(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setMsModal(false)}
              className="px-4 py-2 rounded-xl border text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold"
            >
              Save Milestone
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={updateModal}
        onClose={() => setUpdateModal(false)}
        title="Send Client Update or Approval Request"
      >
        <form onSubmit={createQuickUpdateOrApproval} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Title *
            </label>
            <input
              type="text"
              required
              value={updateTitle}
              onChange={(e) => setUpdateTitle(e.target.value)}
              placeholder="Sprint 2 Staging Build Ready for Review"
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Summary *
            </label>
            <textarea
              rows={3}
              required
              value={updateSummary}
              onChange={(e) => setUpdateSummary(e.target.value)}
              placeholder="Highlight completed work and items ready for client review..."
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Preview / Deliverable URL
            </label>
            <input
              type="url"
              value={updateLink}
              onChange={(e) => setUpdateLink(e.target.value)}
              placeholder="https://staging.example.com"
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
            />
          </div>
          <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
            <input
              type="checkbox"
              checked={requestApproval}
              onChange={(e) => setRequestApproval(e.target.checked)}
              className="rounded border-slate-300 text-indigo-600"
            />
            Request formal client sign-off in Client Approval Portal
          </label>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setUpdateModal(false)}
              className="px-4 py-2 rounded-xl border text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold"
            >
              Submit
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
