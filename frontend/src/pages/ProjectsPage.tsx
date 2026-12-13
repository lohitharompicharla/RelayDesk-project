import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Plus,
  Search,
  Calendar,
  IndianRupee,
  Archive,
  Trash2,
  ArrowRight,
  Pencil,
} from "lucide-react";
import {
  apiFetch,
  formatCurrency,
  formatDate,
  toInputDate,
} from "../lib/api";
import type { Client, Project, ProjectStatus } from "../types";
import { StatusBadge } from "../components/StatusBadge";
import { Modal } from "../components/Modal";

export function ProjectsPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Project | null>(null);
  const [error, setError] = useState("");

  // Form state
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [clientId, setClientId] = useState("");
  const [status, setStatus] = useState<ProjectStatus>("active");
  const [startDate, setStartDate] = useState(toInputDate(new Date().toISOString()));
  const [deadline, setDeadline] = useState("");
  const [budget, setBudget] = useState("75000");
  const [membersText, setMembersText] = useState("Lohitha Rompicherla");
  const [saving, setSaving] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (statusFilter !== "all") qs.set("status", statusFilter);
      if (statusFilter === "archived") qs.set("includeArchived", "true");
      if (search.trim()) qs.set("search", search.trim());

      const [projRes, clientRes] = await Promise.all([
        apiFetch<{ projects: Project[] }>(`/projects?${qs.toString()}`),
        apiFetch<{ clients: Client[] }>("/clients"),
      ]);
      setProjects(projRes.projects);
      setClients(clientRes.clients);
      if (!clientId && clientRes.clients[0]) {
        setClientId(clientRes.clients[0]._id);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load projects");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, [statusFilter]);

  const openCreate = () => {
    setEditing(null);
    setName("");
    setDescription("");
    setClientId(clients[0]?._id || "");
    setStatus("active");
    setStartDate(toInputDate(new Date().toISOString()));
    setDeadline("");
    setBudget("75000");
    setMembersText("Lohitha Rompicherla");
    setModalOpen(true);
  };

  const openEdit = (p: Project) => {
    setEditing(p);
    setName(p.name);
    setDescription(p.description || "");
    setClientId(typeof p.clientId === "object" ? p.clientId._id : p.clientId);
    setStatus(p.status);
    setStartDate(toInputDate(p.startDate));
    setDeadline(toInputDate(p.deadline));
    setBudget(String(p.budget || 0));
    setMembersText((p.assignedMembers || []).join(", "));
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const payload = {
        name,
        description,
        clientId,
        status,
        startDate,
        deadline,
        budget: Number(budget) || 0,
        currency: "INR",
        assignedMembers: membersText
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
      };

      if (editing) {
        await apiFetch(`/projects/${editing._id}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
      } else {
        await apiFetch("/projects", {
          method: "POST",
          body: JSON.stringify(payload),
        });
      }
      setModalOpen(false);
      await loadData();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to save project");
    } finally {
      setSaving(false);
    }
  };

  const handleArchiveOrDelete = async (p: Project, permanent = false) => {
    if (
      !window.confirm(
        permanent
          ? `Permanently delete "${p.name}" and all its tasks/milestones?`
          : `Archive project "${p.name}"?`
      )
    ) {
      return;
    }
    try {
      await apiFetch(`/projects/${p._id}${permanent ? "?permanent=true" : ""}`, {
        method: "DELETE",
      });
      await loadData();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Action failed");
    }
  };

  const filtered = projects.filter((p) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    const clientName =
      typeof p.clientId === "object" ? p.clientId.company.toLowerCase() : "";
    return (
      p.name.toLowerCase().includes(q) ||
      p.description.toLowerCase().includes(q) ||
      clientName.includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0F172A]">
            Projects
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Manage client engagements, budgets, team members, and delivery
            timelines.
          </p>
        </div>
        <button
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-sm transition-colors"
        >
          <Plus className="w-4 h-4" />
          New Project
        </button>
      </div>

      {error && (
        <div className="px-4 py-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
          {error}
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          {[
            { id: "all", label: "All Active" },
            { id: "active", label: "Active" },
            { id: "in_review", label: "In Review" },
            { id: "planning", label: "Planning" },
            { id: "completed", label: "Completed" },
            { id: "archived", label: "Archived" },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                statusFilter === tab.id
                  ? "bg-indigo-600 text-white"
                  : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search projects or clients..."
            className="w-full pl-9 pr-3.5 py-2 rounded-xl bg-white border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
          />
        </div>
      </div>

      {/* Project Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              className="h-56 bg-white rounded-2xl border border-slate-200 animate-pulse"
            />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
          <p className="text-sm font-medium text-slate-700">
            No matching projects found.
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Create a project here or instruct Claude via MCP to spin one up.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((p) => {
            const clientCompany =
              typeof p.clientId === "object" ? p.clientId.company : "Client";
            return (
              <div
                key={p._id}
                className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:shadow-md hover:border-indigo-200 transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-xs font-semibold text-indigo-600 truncate">
                      {clientCompany}
                    </span>
                    <StatusBadge value={p.status} />
                  </div>

                  <Link
                    to={`/projects/${p._id}`}
                    className="block mt-2 text-base font-bold text-[#0F172A] hover:text-indigo-600 transition-colors"
                  >
                    {p.name}
                  </Link>
                  <p className="mt-1.5 text-xs text-slate-500 line-clamp-2 min-h-[32px]">
                    {p.description || "No project description added."}
                  </p>

                  {/* Progress */}
                  <div className="mt-4">
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="text-slate-500">Completion</span>
                      <span className="font-semibold text-[#0F172A]">
                        {p.completionPercentage}%
                      </span>
                    </div>
                    <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          p.completionPercentage === 100
                            ? "bg-emerald-500"
                            : "bg-indigo-600"
                        }`}
                        style={{ width: `${p.completionPercentage}%` }}
                      />
                    </div>
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-2 text-xs text-slate-600">
                    <div className="flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-slate-400" />
                      <span>{formatDate(p.deadline)}</span>
                    </div>
                    <div className="flex items-center gap-1.5 justify-end font-semibold text-[#0F172A]">
                      <IndianRupee className="w-3.5 h-3.5 text-slate-400" />
                      <span>{formatCurrency(p.budget, p.currency)}</span>
                    </div>
                  </div>
                </div>

                <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between">
                  <div className="text-[11px] text-slate-500">
                    {p.completedTaskCount ?? 0}/{p.taskCount ?? 0} tasks •{" "}
                    {p.completedMilestoneCount ?? 0}/{p.milestoneCount ?? 0}{" "}
                    milestones
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => openEdit(p)}
                      title="Edit project"
                      className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    {p.status !== "archived" ? (
                      <button
                        onClick={() => void handleArchiveOrDelete(p, false)}
                        title="Archive project"
                        className="p-1.5 rounded-lg text-slate-400 hover:text-amber-600 hover:bg-amber-50"
                      >
                        <Archive className="w-3.5 h-3.5" />
                      </button>
                    ) : (
                      <button
                        onClick={() => void handleArchiveOrDelete(p, true)}
                        title="Delete permanently"
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <Link
                      to={`/projects/${p._id}`}
                      className="p-1.5 rounded-lg text-indigo-600 hover:bg-indigo-50"
                      title="Open project"
                    >
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Edit Project" : "Create New Project"}
        subtitle="Set client, budget, delivery deadline, and team assignment."
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Project Name *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Corporate Website Redesign"
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Client *
              </label>
              <select
                required
                value={clientId}
                onChange={(e) => setClientId(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
              >
                {clients.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.company} ({c.name})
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
                onChange={(e) => setStatus(e.target.value as ProjectStatus)}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
              >
                <option value="planning">Planning</option>
                <option value="active">Active</option>
                <option value="in_review">In Review</option>
                <option value="completed">Completed</option>
                <option value="archived">Archived</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Start Date
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Deadline *
              </label>
              <input
                type="date"
                required
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Budget (INR)
              </label>
              <input
                type="number"
                min={0}
                value={budget}
                onChange={(e) => setBudget(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Assigned Members (comma-separated)
            </label>
            <input
              type="text"
              value={membersText}
              onChange={(e) => setMembersText(e.target.value)}
              placeholder="Lohitha Rompicherla, Ananya Sharma"
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Description
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Project deliverables, technical scope, and client goals..."
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold"
            >
              {saving ? "Saving..." : editing ? "Save Changes" : "Create Project"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
