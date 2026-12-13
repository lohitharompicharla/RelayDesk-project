const badgeStyles: Record<string, string> = {
  // Project statuses
  planning: "bg-slate-100 text-slate-700 border-slate-200",
  active: "bg-indigo-50 text-indigo-700 border-indigo-200",
  in_review: "bg-amber-50 text-amber-700 border-amber-200",
  completed: "bg-emerald-50 text-emerald-700 border-emerald-200",
  archived: "bg-slate-100 text-slate-500 border-slate-200",

  // Task statuses
  "To Do": "bg-slate-100 text-slate-700 border-slate-200",
  "In Progress": "bg-indigo-50 text-indigo-700 border-indigo-200",
  "In Review": "bg-amber-50 text-amber-700 border-amber-200",
  Completed: "bg-emerald-50 text-emerald-700 border-emerald-200",

  // Milestones
  pending: "bg-slate-100 text-slate-700 border-slate-200",
  in_progress: "bg-indigo-50 text-indigo-700 border-indigo-200",

  // Priorities
  low: "bg-slate-100 text-slate-600 border-slate-200",
  medium: "bg-sky-50 text-sky-700 border-sky-200",
  high: "bg-orange-50 text-orange-700 border-orange-200",
  urgent: "bg-rose-50 text-rose-700 border-rose-200",

  // Approvals
  approved: "bg-emerald-50 text-emerald-700 border-emerald-200",
  changes_requested: "bg-rose-50 text-rose-700 border-rose-200",
  pending_approval: "bg-amber-50 text-amber-700 border-amber-200",
  draft: "bg-slate-100 text-slate-600 border-slate-200",

  // Sources
  mcp: "bg-violet-50 text-violet-700 border-violet-200",
  web: "bg-slate-100 text-slate-700 border-slate-200",
  client_portal: "bg-teal-50 text-teal-700 border-teal-200",
  system: "bg-slate-100 text-slate-600 border-slate-200",
};

const labels: Record<string, string> = {
  in_review: "In Review",
  in_progress: "In Progress",
  changes_requested: "Revisions Requested",
  pending_approval: "Pending Approval",
  mcp: "Claude MCP",
  web: "Web App",
  client_portal: "Client Portal",
};

export function StatusBadge({ value }: { value: string }) {
  const style =
    badgeStyles[value] || "bg-slate-100 text-slate-700 border-slate-200";
  const label =
    labels[value] ||
    value
      .replace(/_/g, " ")
      .replace(/\b\w/g, (c) => c.toUpperCase());

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${style}`}
    >
      {label}
    </span>
  );
}
