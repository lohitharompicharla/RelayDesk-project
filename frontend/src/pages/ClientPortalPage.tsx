import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import {
  Calendar,
  CheckCircle2,
  ExternalLink,
  MessageSquare,
  RotateCcw,
  ShieldCheck,
} from "lucide-react";
import { apiFetch, formatDate } from "../lib/api";
import type { Approval, Deliverable, Milestone } from "../types";
import { Logo } from "../components/Logo";
import { StatusBadge } from "../components/StatusBadge";

interface PortalData {
  project: {
    id: string;
    name: string;
    description: string;
    status: string;
    startDate: string;
    deadline: string;
    completionPercentage: number;
    client?: { name: string; company: string; email: string };
  };
  milestones: Milestone[];
  taskSummary: { total: number; completed: number };
  deliverables: Deliverable[];
  approvals: Approval[];
}

export function ClientPortalPage() {
  const { token } = useParams<{ token: string }>();
  const [data, setData] = useState<PortalData | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const [clientName, setClientName] = useState("");
  const [commentsByApproval, setCommentsByApproval] = useState<
    Record<string, string>
  >({});
  const [generalComment, setGeneralComment] = useState("");
  const [feedbackMsg, setFeedbackMsg] = useState("");
  const [submittingId, setSubmittingId] = useState<string | null>(null);

  const loadPortal = async () => {
    if (!token) return;
    try {
      const res = await apiFetch<PortalData>(`/portal/${token}`, {
        skipAuth: true,
      });
      setData(res);
      if (!clientName && res.project.client?.name) {
        setClientName(res.project.client.name);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Invalid portal link");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadPortal();
  }, [token]);

  const submitDecision = async (
    approvalId: string,
    decision: "approved" | "changes_requested"
  ) => {
    if (!token) return;
    setSubmittingId(approvalId);
    setFeedbackMsg("");
    try {
      await apiFetch(`/portal/${token}/decision`, {
        method: "POST",
        skipAuth: true,
        body: JSON.stringify({
          approvalId,
          decision,
          clientName: clientName.trim() || "Client Reviewer",
          comment: commentsByApproval[approvalId] || undefined,
        }),
      });
      setFeedbackMsg(
        decision === "approved"
          ? "Deliverable approved! Thank you for signing off."
          : "Revision request sent to the delivery team."
      );
      await loadPortal();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to submit decision");
    } finally {
      setSubmittingId(null);
    }
  };

  const submitComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !generalComment.trim()) return;
    await apiFetch(`/portal/${token}/comment`, {
      method: "POST",
      skipAuth: true,
      body: JSON.stringify({
        clientName: clientName.trim() || "Client Reviewer",
        comment: generalComment.trim(),
      }),
    });
    setGeneralComment("");
    setFeedbackMsg("Your comment has been shared with the project team.");
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-6">
        <div className="text-sm text-slate-500">Loading client portal...</div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200 p-8 text-center">
          <Logo size="md" />
          <h1 className="mt-6 text-lg font-bold text-[#0F172A]">
            Portal Link Unavailable
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            {error || "This approval link is invalid or has been revoked."}
          </p>
        </div>
      </div>
    );
  }

  const { project, milestones, taskSummary, deliverables, approvals } = data;

  return (
    <div className="min-h-screen bg-[#F8FAFC] pb-16">
      {/* Top Bar */}
      <header className="bg-white border-b border-slate-200/80">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between gap-4">
          <Logo size="sm" />
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold">
            <ShieldCheck className="w-3.5 h-3.5" />
            Verified Client Portal
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 mt-8 space-y-6">
        {feedbackMsg && (
          <div className="px-4 py-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-medium">
            {feedbackMsg}
          </div>
        )}

        {/* Project Summary Card */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 sm:p-8 shadow-2xs">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <span className="text-xs font-semibold text-indigo-600">
                  Prepared for {project.client?.company}
                </span>
                <StatusBadge value={project.status} />
              </div>
              <h1 className="text-2xl font-bold text-[#0F172A] mt-1">
                {project.name}
              </h1>
              <p className="text-sm text-slate-600 mt-1.5 max-w-2xl">
                {project.description}
              </p>
            </div>
            <div className="text-left sm:text-right shrink-0">
              <div className="text-xs text-slate-500">Target Delivery</div>
              <div className="text-sm font-bold text-[#0F172A] inline-flex items-center gap-1.5 mt-0.5">
                <Calendar className="w-4 h-4 text-indigo-600" />
                {formatDate(project.deadline)}
              </div>
            </div>
          </div>

          <div className="mt-6 pt-5 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-3 gap-4 items-center">
            <div className="sm:col-span-2">
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="font-medium text-slate-600">
                  Overall Project Progress
                </span>
                <span className="font-bold text-[#0F172A]">
                  {project.completionPercentage}% ({taskSummary.completed}/
                  {taskSummary.total} tasks completed)
                </span>
              </div>
              <div className="h-3 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-indigo-600 to-violet-500 rounded-full"
                  style={{ width: `${project.completionPercentage}%` }}
                />
              </div>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                Your Name (for sign-off record)
              </label>
              <input
                type="text"
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                placeholder="Your full name"
                className="w-full px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-medium"
              />
            </div>
          </div>
        </div>

        {/* Approvals Section */}
        <div className="space-y-4">
          <h2 className="text-lg font-bold text-[#0F172A]">
            Deliverables & Approvals ({approvals.length})
          </h2>
          {approvals.length === 0 ? (
            <div className="bg-white rounded-2xl border p-8 text-center text-sm text-slate-500">
              No items currently awaiting sign-off.
            </div>
          ) : (
            approvals.map((a) => (
              <div
                key={a._id}
                className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-2xs space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-base font-bold text-[#0F172A]">
                        {a.title}
                      </h3>
                      <StatusBadge value={a.status} />
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Requested by {a.requestedBy} • {formatDate(a.requestedAt)}
                    </p>
                  </div>
                  {a.deliverableId?.linkUrl && (
                    <a
                      href={a.deliverableId.linkUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-indigo-200 bg-indigo-50 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 shrink-0"
                    >
                      Inspect Deliverable
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>

                {a.summary && (
                  <p className="text-sm text-slate-600">{a.summary}</p>
                )}

                {a.status === "pending" ? (
                  <div className="pt-3 border-t border-slate-100 space-y-3">
                    <textarea
                      rows={2}
                      value={commentsByApproval[a._id] || ""}
                      onChange={(e) =>
                        setCommentsByApproval((prev) => ({
                          ...prev,
                          [a._id]: e.target.value,
                        }))
                      }
                      placeholder="Add optional approval note or specific revision feedback..."
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                    />
                    <div className="flex flex-wrap gap-2">
                      <button
                        disabled={submittingId === a._id}
                        onClick={() => void submitDecision(a._id, "approved")}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        Approve Deliverable
                      </button>
                      <button
                        disabled={submittingId === a._id}
                        onClick={() =>
                          void submitDecision(a._id, "changes_requested")
                        }
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-rose-200 text-rose-700 hover:bg-rose-50 text-xs font-semibold"
                      >
                        <RotateCcw className="w-4 h-4" />
                        Request Revisions
                      </button>
                    </div>
                  </div>
                ) : (
                  a.clientComment && (
                    <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700">
                      <span className="font-semibold">
                        {a.decidedBy} ({formatDate(a.decidedAt)}):{" "}
                      </span>
                      {a.clientComment}
                    </div>
                  )
                )}
              </div>
            ))
          )}
        </div>

        {/* Milestones & Updates grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-6">
            <h2 className="text-base font-bold text-[#0F172A] mb-4">
              Project Milestones
            </h2>
            <div className="space-y-3">
              {milestones.map((m) => (
                <div
                  key={m._id}
                  className="p-3.5 rounded-xl bg-slate-50/70 border border-slate-100 flex items-center justify-between gap-3"
                >
                  <div>
                    <div className="text-sm font-semibold text-[#0F172A]">
                      {m.title}
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5">
                      {m.deadline ? formatDate(m.deadline) : "TBD"}
                    </div>
                  </div>
                  <StatusBadge value={m.status} />
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 p-6">
            <h2 className="text-base font-bold text-[#0F172A] mb-4">
              Recent Updates & Feedback
            </h2>
            <div className="space-y-3 mb-5">
              {deliverables.slice(0, 4).map((d) => (
                <div
                  key={d._id}
                  className="p-3.5 rounded-xl bg-slate-50/70 border border-slate-100"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#0F172A]">
                      {d.title}
                    </span>
                    <StatusBadge value={d.status} />
                  </div>
                  <p className="text-xs text-slate-600 mt-1">{d.description}</p>
                </div>
              ))}
            </div>

            <form onSubmit={submitComment} className="space-y-2.5 pt-3 border-t">
              <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                <MessageSquare className="w-3.5 h-3.5 text-indigo-600" />
                Leave a comment for the team
              </label>
              <textarea
                rows={2}
                value={generalComment}
                onChange={(e) => setGeneralComment(e.target.value)}
                placeholder="Share feedback or questions..."
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold"
              >
                Send Comment
              </button>
            </form>
          </div>
        </div>
      </main>
    </div>
  );
}
