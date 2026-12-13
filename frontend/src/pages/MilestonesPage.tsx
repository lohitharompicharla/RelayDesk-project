import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Calendar, CheckCircle2, Flag, Pencil, Plus, Trash2 } from "lucide-react";
import { apiFetch, formatDate, toInputDate } from "../lib/api";
import type { Milestone, MilestoneStatus, Project } from "../types";
import { StatusBadge } from "../components/StatusBadge";
import { Modal } from "../components/Modal";

export function MilestonesPage() {
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [projectFilter, setProjectFilter] = useState("all");
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Milestone | null>(null);
  const [projectId, setProjectId] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [deadline, setDeadline] = useState("");
  const [status, setStatus] = useState<MilestoneStatus>("pending");

  const loadData = async () => {
    setLoading(true);
    try {
      const qs = projectFilter !== "all" ? `?projectId=${projectFilter}` : "";
      const [msRes, projRes] = await Promise.all([
        apiFetch<{ milestones: Milestone[] }>(`/milestones${qs}`),
        apiFetch<{ projects: Project[] }>("/projects"),
      ]);
      setMilestones(msRes.milestones);
      setProjects(projRes.projects);
      if (!projectId && projRes.projects[0]) {
        setProjectId(projRes.projects[0]._id);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, [projectFilter]);

  const openCreate = () => {
    setEditing(null);
    setProjectId(
      projectFilter !== "all" ? projectFilter : projects[0]?._id || ""
    );
    setTitle("");
    setDescription("");
    setDeadline("");
    setStatus("pending");
    setModalOpen(true);
  };

  const openEdit = (m: Milestone) => {
    setEditing(m);
    setProjectId(typeof m.projectId === "object" ? m.projectId._id : m.projectId);
    setTitle(m.title);
    setDescription(m.description || "");
    setDeadline(toInputDate(m.deadline));
    setStatus(m.status);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editing) {
      await apiFetch(`/milestones/${editing._id}`, {
        method: "PATCH",
        body: JSON.stringify({
          title,
          description,
          deadline: deadline || null,
          status,
        }),
      });
    } else {
      await apiFetch("/milestones", {
        method: "POST",
        body: JSON.stringify({
          projectId,
          title,
          description,
          deadline: deadline || undefined,
          status,
        }),
      });
    }
    setModalOpen(false);
    await loadData();
  };

  const handleToggle = async (m: Milestone) => {
    const next = m.status === "completed" ? "in_progress" : "completed";
    await apiFetch(`/milestones/${m._id}`, {
      method: "PATCH",
      body: JSON.stringify({ status: next }),
    });
    await loadData();
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Delete this milestone?")) return;
    await apiFetch(`/milestones/${id}`, { method: "DELETE" });
    await loadData();
  };

  // Group milestones by project for timeline view
  const grouped = milestones.reduce<
    Record<string, { projectName: string; projectId: string; items: Milestone[] }>
  >((acc, m) => {
    const pid = typeof m.projectId === "object" ? m.projectId._id : m.projectId;
    const pname =
      typeof m.projectId === "object" ? m.projectId.name : "Project";
    if (!acc[pid]) {
      acc[pid] = { projectId: pid, projectName: pname, items: [] };
    }
    acc[pid].items.push(m);
    return acc;
  }, {});

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0F172A]">
            Milestones & Timelines
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Track project phases, delivery checkpoints, and completion dates.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <select
            value={projectFilter}
            onChange={(e) => setProjectFilter(e.target.value)}
            className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700"
          >
            <option value="all">All Projects</option>
            {projects.map((p) => (
              <option key={p._id} value={p._id}>
                {p.name}
              </option>
            ))}
          </select>
          <button
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-sm"
          >
            <Plus className="w-4 h-4" />
            New Milestone
          </button>
        </div>
      </div>

      {loading ? (
        <div className="h-64 bg-white rounded-2xl border animate-pulse" />
      ) : Object.keys(grouped).length === 0 ? (
        <div className="bg-white rounded-2xl border p-12 text-center text-sm text-slate-500">
          No milestones found. Create a milestone or ask Claude via MCP!
        </div>
      ) : (
        <div className="space-y-6">
          {Object.values(grouped).map((group) => (
            <div
              key={group.projectId}
              className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-2xs"
            >
              <div className="flex items-center justify-between mb-5 pb-3 border-b border-slate-100">
                <Link
                  to={`/projects/${group.projectId}`}
                  className="text-base font-bold text-[#0F172A] hover:text-indigo-600 flex items-center gap-2"
                >
                  <Flag className="w-4 h-4 text-indigo-600" />
                  {group.projectName}
                </Link>
                <span className="text-xs text-slate-500">
                  {group.items.filter((i) => i.status === "completed").length}/
                  {group.items.length} completed
                </span>
              </div>

              {/* Vertical Timeline */}
              <div className="relative pl-6 space-y-4 before:content-[''] before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
                {group.items.map((m) => (
                  <div
                    key={m._id}
                    className="relative p-4 rounded-xl bg-slate-50/70 border border-slate-200/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <span
                      className={`absolute -left-[22px] top-5 w-3.5 h-3.5 rounded-full border-2 border-white ${
                        m.status === "completed"
                          ? "bg-emerald-500"
                          : m.status === "in_progress"
                            ? "bg-indigo-600"
                            : "bg-slate-400"
                      }`}
                    />
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-sm font-semibold text-[#0F172A]">
                          {m.title}
                        </h3>
                        <StatusBadge value={m.status} />
                      </div>
                      {m.description && (
                        <p className="text-xs text-slate-500 mt-1">
                          {m.description}
                        </p>
                      )}
                      <div className="mt-1.5 flex items-center gap-4 text-[11px] text-slate-500">
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          {m.deadline ? formatDate(m.deadline) : "No target date"}
                        </span>
                        <span>
                          Tasks: {m.completedTaskCount ?? 0}/{m.taskCount ?? 0}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        onClick={() => void handleToggle(m)}
                        className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold border ${
                          m.status === "completed"
                            ? "bg-white border-slate-200 text-slate-600 hover:bg-slate-100"
                            : "bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100"
                        }`}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {m.status === "completed" ? "Reopen" : "Complete"}
                      </button>
                      <button
                        onClick={() => openEdit(m)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-white"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => void handleDelete(m._id)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-white"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Edit Milestone" : "Create Milestone"}
      >
        <form onSubmit={handleSave} className="space-y-4">
          {!editing && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Project *
              </label>
              <select
                required
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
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
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Milestone Title *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Frontend Development"
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Target Date
              </label>
              <input
                type="date"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as MilestoneStatus)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
              >
                <option value="pending">Pending</option>
                <option value="in_progress">In Progress</option>
                <option value="completed">Completed</option>
              </select>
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
              className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold"
            >
              Save Milestone
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
