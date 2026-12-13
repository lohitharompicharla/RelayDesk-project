import { useEffect, useState } from "react";
import {
  Plus,
  Search,
  Calendar,
  LayoutGrid,
  List,
  Pencil,
  Trash2,
} from "lucide-react";
import { apiFetch, formatDate, toInputDate } from "../lib/api";
import type {
  Milestone,
  Project,
  Task,
  TaskPriority,
  TaskStatus,
} from "../types";
import { StatusBadge } from "../components/StatusBadge";
import { Modal } from "../components/Modal";

const COLUMNS: TaskStatus[] = [
  "To Do",
  "In Progress",
  "In Review",
  "Completed",
];

const columnAccents: Record<TaskStatus, string> = {
  "To Do": "border-t-slate-400",
  "In Progress": "border-t-indigo-500",
  "In Review": "border-t-amber-400",
  Completed: "border-t-emerald-500",
};

export function TasksPage() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<"kanban" | "list">("kanban");

  const [projectFilter, setProjectFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);

  // Create / Edit modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Task | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [projectId, setProjectId] = useState("");
  const [milestoneId, setMilestoneId] = useState("");
  const [status, setStatus] = useState<TaskStatus>("To Do");
  const [priority, setPriority] = useState<TaskPriority>("medium");
  const [assignee, setAssignee] = useState("Lohitha Rompicherla");
  const [deadline, setDeadline] = useState("");
  const [saving, setSaving] = useState(false);

  const loadAll = async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (projectFilter !== "all") qs.set("projectId", projectFilter);
      if (priorityFilter !== "all") qs.set("priority", priorityFilter);
      if (search.trim()) qs.set("search", search.trim());

      const [taskRes, projRes, msRes] = await Promise.all([
        apiFetch<{ tasks: Task[] }>(`/tasks?${qs.toString()}`),
        apiFetch<{ projects: Project[] }>("/projects"),
        apiFetch<{ milestones: Milestone[] }>("/milestones"),
      ]);
      setTasks(taskRes.tasks);
      setProjects(projRes.projects);
      setMilestones(msRes.milestones);
      if (!projectId && projRes.projects[0]) {
        setProjectId(projRes.projects[0]._id);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAll();
  }, [projectFilter, priorityFilter]);

  const openCreate = (defaultStatus: TaskStatus = "To Do") => {
    setEditing(null);
    setTitle("");
    setDescription("");
    setProjectId(
      projectFilter !== "all" ? projectFilter : projects[0]?._id || ""
    );
    setMilestoneId("");
    setStatus(defaultStatus);
    setPriority("medium");
    setAssignee("Lohitha Rompicherla");
    setDeadline("");
    setModalOpen(true);
  };

  const openEdit = (t: Task) => {
    setEditing(t);
    setTitle(t.title);
    setDescription(t.description || "");
    setProjectId(typeof t.projectId === "object" ? t.projectId._id : t.projectId);
    setMilestoneId(
      typeof t.milestoneId === "object" && t.milestoneId
        ? t.milestoneId._id
        : (t.milestoneId as string) || ""
    );
    setStatus(t.status);
    setPriority(t.priority);
    setAssignee(t.assignee || "");
    setDeadline(toInputDate(t.deadline));
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        await apiFetch(`/tasks/${editing._id}`, {
          method: "PATCH",
          body: JSON.stringify({
            title,
            description,
            milestoneId: milestoneId || null,
            status,
            priority,
            assignee,
            deadline: deadline || null,
          }),
        });
      } else {
        await apiFetch("/tasks", {
          method: "POST",
          body: JSON.stringify({
            projectId,
            milestoneId: milestoneId || undefined,
            title,
            description,
            status,
            priority,
            assignee,
            deadline: deadline || undefined,
          }),
        });
      }
      setModalOpen(false);
      await loadAll();
    } finally {
      setSaving(false);
    }
  };

  const moveTask = async (taskId: string, nextStatus: TaskStatus) => {
    setTasks((prev) =>
      prev.map((t) => (t._id === taskId ? { ...t, status: nextStatus } : t))
    );
    await apiFetch(`/tasks/${taskId}`, {
      method: "PATCH",
      body: JSON.stringify({ status: nextStatus }),
    });
  };

  const handleDelete = async (taskId: string) => {
    if (!window.confirm("Delete this task?")) return;
    await apiFetch(`/tasks/${taskId}`, { method: "DELETE" });
    await loadAll();
  };

  const filteredTasks = tasks.filter((t) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      t.title.toLowerCase().includes(q) ||
      t.description.toLowerCase().includes(q) ||
      t.assignee.toLowerCase().includes(q)
    );
  });

  const projectMilestones = milestones.filter((m) => {
    const mProjId =
      typeof m.projectId === "object" ? m.projectId._id : m.projectId;
    return mProjId === projectId;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0F172A]">
            Tasks & Kanban Board
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Drag cards across stages or edit priorities and deadlines in real
            time.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-xl bg-white border border-slate-200 p-1">
            <button
              onClick={() => setView("kanban")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold ${
                view === "kanban"
                  ? "bg-indigo-600 text-white"
                  : "text-slate-600 hover:bg-slate-50"
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              Kanban
            </button>
            <button
              onClick={() => setView("list")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold ${
                view === "list"
                  ? "bg-indigo-600 text-white"
                  : "text-slate-600 hover:bg-slate-50"
              }`}
            >
              <List className="w-3.5 h-3.5" />
              List
            </button>
          </div>
          <button
            onClick={() => openCreate("To Do")}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-sm"
          >
            <Plus className="w-4 h-4" />
            New Task
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-3.5 flex flex-col md:flex-row items-stretch md:items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter tasks by title or assignee..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>

        <select
          value={projectFilter}
          onChange={(e) => setProjectFilter(e.target.value)}
          className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 bg-white"
        >
          <option value="all">All Projects</option>
          {projects.map((p) => (
            <option key={p._id} value={p._id}>
              {p.name}
            </option>
          ))}
        </select>

        <select
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value)}
          className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 bg-white"
        >
          <option value="all">All Priorities</option>
          <option value="urgent">Urgent</option>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </select>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {COLUMNS.map((c) => (
            <div
              key={c}
              className="h-80 bg-white rounded-2xl border border-slate-200 animate-pulse"
            />
          ))}
        </div>
      ) : view === "kanban" ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 items-start">
          {COLUMNS.map((col) => {
            const colTasks = filteredTasks.filter((t) => t.status === col);
            return (
              <div
                key={col}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  if (draggedTaskId) {
                    void moveTask(draggedTaskId, col);
                    setDraggedTaskId(null);
                  }
                }}
                className={`bg-slate-100/70 rounded-2xl border border-slate-200/80 border-t-4 ${columnAccents[col]} p-3.5 min-h-[420px] flex flex-col`}
              >
                <div className="flex items-center justify-between mb-3 px-1">
                  <div className="flex items-center gap-2">
                    <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                      {col}
                    </h2>
                    <span className="px-2 py-0.5 rounded-full bg-white border border-slate-200 text-[11px] font-semibold text-slate-600">
                      {colTasks.length}
                    </span>
                  </div>
                  <button
                    onClick={() => openCreate(col)}
                    className="p-1 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-white"
                    title={`Add task to ${col}`}
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                <div className="space-y-2.5 flex-1">
                  {colTasks.map((t) => {
                    const projName =
                      typeof t.projectId === "object" ? t.projectId?.name : "";
                    const msTitle =
                      typeof t.milestoneId === "object" && t.milestoneId
                        ? t.milestoneId.title
                        : "";
                    const isOverdue =
                      t.status !== "Completed" &&
                      t.deadline &&
                      new Date(t.deadline) < new Date();

                    return (
                      <div
                        key={t._id}
                        draggable
                        onDragStart={() => setDraggedTaskId(t._id)}
                        className="bg-white rounded-xl border border-slate-200/90 p-3.5 shadow-2xs hover:border-indigo-300 cursor-grab active:cursor-grabbing transition-all"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <StatusBadge value={t.priority} />
                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => openEdit(t)}
                              className="p-1 rounded text-slate-400 hover:text-indigo-600"
                              title="Edit task"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => void handleDelete(t._id)}
                              className="p-1 rounded text-slate-400 hover:text-rose-600"
                              title="Delete task"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        <h3 className="mt-2 text-sm font-semibold text-[#0F172A] leading-snug">
                          {t.title}
                        </h3>

                        {projName && (
                          <div className="mt-1 text-[11px] font-medium text-indigo-600 truncate">
                            {projName}
                          </div>
                        )}
                        {msTitle && (
                          <div className="mt-0.5 text-[11px] text-slate-400 truncate">
                            Milestone: {msTitle}
                          </div>
                        )}

                        <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2 text-[11px]">
                          <span className="text-slate-600 font-medium truncate">
                            {t.assignee}
                          </span>
                          {t.deadline && (
                            <span
                              className={`inline-flex items-center gap-1 shrink-0 ${
                                isOverdue
                                  ? "text-rose-600 font-semibold"
                                  : "text-slate-500"
                              }`}
                            >
                              <Calendar className="w-3 h-3" />
                              {formatDate(t.deadline)}
                            </span>
                          )}
                        </div>

                        <select
                          value={t.status}
                          onChange={(e) =>
                            void moveTask(t._id, e.target.value as TaskStatus)
                          }
                          className="mt-2.5 w-full px-2 py-1 rounded-lg bg-slate-50 border border-slate-200 text-[11px] font-medium text-slate-700"
                        >
                          {COLUMNS.map((s) => (
                            <option key={s} value={s}>
                              Move to: {s}
                            </option>
                          ))}
                        </select>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200/80 overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 text-[11px] uppercase tracking-wider text-slate-500 bg-slate-50/70">
                <th className="py-3 px-4 font-semibold">Task</th>
                <th className="py-3 px-4 font-semibold">Project</th>
                <th className="py-3 px-4 font-semibold">Priority</th>
                <th className="py-3 px-4 font-semibold">Status</th>
                <th className="py-3 px-4 font-semibold">Assignee</th>
                <th className="py-3 px-4 font-semibold">Deadline</th>
                <th className="py-3 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filteredTasks.map((t) => (
                <tr key={t._id} className="hover:bg-slate-50/60">
                  <td className="py-3 px-4 font-semibold text-[#0F172A]">
                    {t.title}
                  </td>
                  <td className="py-3 px-4 text-xs text-indigo-600 font-medium">
                    {typeof t.projectId === "object" ? t.projectId?.name : ""}
                  </td>
                  <td className="py-3 px-4">
                    <StatusBadge value={t.priority} />
                  </td>
                  <td className="py-3 px-4">
                    <select
                      value={t.status}
                      onChange={(e) =>
                        void moveTask(t._id, e.target.value as TaskStatus)
                      }
                      className="px-2.5 py-1 rounded-lg border border-slate-200 text-xs font-medium bg-white"
                    >
                      {COLUMNS.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-600">
                    {t.assignee}
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-500">
                    {t.deadline ? formatDate(t.deadline) : "—"}
                  </td>
                  <td className="py-3 px-4 text-right space-x-1">
                    <button
                      onClick={() => openEdit(t)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => void handleDelete(t._id)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Edit Task" : "Create New Task"}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Task Title *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Build responsive navigation & footer"
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
            />
          </div>

          {!editing && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Project *
              </label>
              <select
                required
                value={projectId}
                onChange={(e) => {
                  setProjectId(e.target.value);
                  setMilestoneId("");
                }}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm bg-white"
              >
                {projects.map((p) => (
                  <option key={p._id} value={p._id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Milestone
              </label>
              <select
                value={milestoneId}
                onChange={(e) => setMilestoneId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
              >
                <option value="">None</option>
                {projectMilestones.map((m) => (
                  <option key={m._id} value={m._id}>
                    {m.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as TaskStatus)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
              >
                {COLUMNS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Priority
              </label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as TaskPriority)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Assignee
              </label>
              <input
                type="text"
                value={assignee}
                onChange={(e) => setAssignee(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Deadline
              </label>
              <input
                type="date"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Description
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-xl border text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold"
            >
              {saving ? "Saving..." : editing ? "Update Task" : "Create Task"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
