import { useEffect, useState } from "react";
import {
  CheckCircle2,
  ExternalLink,
  Plus,
  RotateCcw,
} from "lucide-react";
import { apiFetch, formatDate } from "../lib/api";
import type { Approval, Project } from "../types";
import { StatusBadge } from "../components/StatusBadge";
import { Modal } from "../components/Modal";

export function ApprovalsPage() {
  const [approvals, setApprovals] = useState<Approval[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [statusFilter, setStatusFilter] = useState("all");
  const [loading, setLoading] = useState(true);

  // Submit new approval modal
  const [createOpen, setCreateOpen] = useState(false);
  const [projectId, setProjectId] = useState("");
  const [title, setTitle] = useState("");
  const [summary, setSummary] = useState("");
  const [linkUrl, setLinkUrl] = useState("");

  // Decision modal
  const [deciding, setDeciding] = useState<Approval | null>(null);
  const [decision, setDecision] = useState<"approved" | "changes_requested">(
    "approved"
  );
  const [decidedBy, setDecidedBy] = useState("");
  const [comment, setComment] = useState("");

  const loadData = async () => {
    setLoading(true);
    try {
      const qs = statusFilter !== "all" ? `?status=${statusFilter}` : "";
      const [appRes, projRes] = await Promise.all([
        apiFetch<{ approvals: Approval[] }>(`/approvals${qs}`),
        apiFetch<{ projects: Project[] }>("/projects"),
      ]);
      setApprovals(appRes.approvals);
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
  }, [statusFilter]);

  const handleSubmitApproval = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch("/approvals", {
      method: "POST",
      body: JSON.stringify({
        projectId,
        title,
        summary,
        linkUrl: linkUrl || undefined,
      }),
    });
    setTitle("");
    setSummary("");
    setLinkUrl("");
    setCreateOpen(false);
    await loadData();
  };

  const handleDecision = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deciding) return;
    await apiFetch(`/approvals/${deciding._id}/decision`, {
      method: "PATCH",
      body: JSON.stringify({
        decision,
        decidedBy,
        clientComment: comment,
      }),
    });
    setDeciding(null);
    setComment("");
    await loadData();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0F172A]">
            Client Approvals
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Track deliverable sign-offs, client revision requests, and share
            portal links.
          </p>
        </div>
        <button
          onClick={() => setCreateOpen(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-sm"
        >
          <Plus className="w-4 h-4" />
          Submit Deliverable for Approval
        </button>
      </div>

      <div className="flex items-center gap-1.5">
        {[
          { id: "all", label: "All" },
          { id: "pending", label: "Pending" },
          { id: "approved", label: "Approved" },
          { id: "changes_requested", label: "Revisions Requested" },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setStatusFilter(tab.id)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
              statusFilter === tab.id
                ? "bg-indigo-600 text-white"
                : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="h-64 bg-white rounded-2xl border animate-pulse" />
      ) : approvals.length === 0 ? (
        <div className="bg-white rounded-2xl border p-12 text-center text-sm text-slate-500">
          No approval requests match this filter.
        </div>
      ) : (
        <div className="space-y-4">
          {approvals.map((a) => {
            const proj =
              typeof a.projectId === "object" ? a.projectId : undefined;
            return (
              <div
                key={a._id}
                className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs"
              >
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <span className="text-xs font-semibold text-indigo-600">
                        {proj?.name || "Project"}{" "}
                        {proj?.clientId?.company
                          ? `• ${proj.clientId.company}`
                          : ""}
                      </span>
                      <StatusBadge value={a.status} />
                    </div>
                    <h3 className="text-base font-bold text-[#0F172A] mt-1">
                      {a.title}
                    </h3>
                    {a.summary && (
                      <p className="text-xs text-slate-600 mt-1.5 max-w-2xl">
                        {a.summary}
                      </p>
                    )}
                    <div className="mt-2 text-[11px] text-slate-400">
                      Requested by {a.requestedBy} on {formatDate(a.requestedAt)}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {proj?.portalToken && (
                      <a
                        href={`/portal/${proj.portalToken}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-indigo-200 bg-indigo-50/70 text-xs font-semibold text-indigo-700 hover:bg-indigo-50"
                      >
                        Client Portal
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                    {a.status === "pending" && (
                      <>
                        <button
                          onClick={() => {
                            setDeciding(a);
                            setDecision("approved");
                            setDecidedBy(proj?.clientId?.name || "Client");
                          }}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Record Approval
                        </button>
                        <button
                          onClick={() => {
                            setDeciding(a);
                            setDecision("changes_requested");
                            setDecidedBy(proj?.clientId?.name || "Client");
                          }}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50 text-xs font-semibold"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          Request Revisions
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {a.clientComment && (
                  <div className="mt-4 p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700">
                    <span className="font-semibold">
                      {a.decidedBy || "Client"} ({formatDate(a.decidedAt)}):{" "}
                    </span>
                    {a.clientComment}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Submit Deliverable for Client Approval"
      >
        <form onSubmit={handleSubmitApproval} className="space-y-4">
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
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Approval Title *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Approve Homepage & Design System v1"
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Deliverable Summary
            </label>
            <textarea
              rows={3}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="What should the client review and confirm?"
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Preview URL
            </label>
            <input
              type="url"
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
              placeholder="https://figma.com/file/..."
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="px-4 py-2 rounded-xl border text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold"
            >
              Submit for Approval
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(deciding)}
        onClose={() => setDeciding(null)}
        title={
          decision === "approved"
            ? "Record Client Approval"
            : "Record Revision Request"
        }
      >
        <form onSubmit={handleDecision} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Client Contact Name
            </label>
            <input
              type="text"
              required
              value={decidedBy}
              onChange={(e) => setDecidedBy(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Client Comment / Feedback
            </label>
            <textarea
              rows={3}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Optional sign-off note or requested changes..."
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setDeciding(null)}
              className="px-4 py-2 rounded-xl border text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className={`px-4 py-2 rounded-xl text-white text-xs font-semibold ${
                decision === "approved" ? "bg-emerald-600" : "bg-rose-600"
              }`}
            >
              Confirm
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
