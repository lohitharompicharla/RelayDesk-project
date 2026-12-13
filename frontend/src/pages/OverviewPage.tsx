import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  FolderKanban,
  Activity as ActivityIcon,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Flag,
  ArrowUpRight,
  Sparkles,
} from "lucide-react";
import { apiFetch, formatCurrency, formatDate } from "../lib/api";
import type { DashboardOverview } from "../types";
import { StatusBadge } from "../components/StatusBadge";

export function OverviewPage() {
  const [data, setData] = useState<DashboardOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    apiFetch<DashboardOverview>("/dashboard/overview")
      .then(setData)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-8 w-56 bg-slate-200 rounded-lg" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-28 bg-white rounded-2xl border border-slate-200" />
          ))}
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-6 bg-rose-50 border border-rose-200 rounded-2xl text-rose-700 text-sm">
        Failed to load dashboard overview: {error}
      </div>
    );
  }

  const { metrics, taskStatusCounts, projectProgress } = data;
  const totalTaskDist = Math.max(
    1,
    Object.values(taskStatusCounts).reduce((a, b) => a + b, 0)
  );

  const kpis = [
    {
      label: "Total Projects",
      value: metrics.totalProjects,
      sub: `${metrics.totalClients} active clients`,
      icon: FolderKanban,
      color: "text-indigo-600 bg-indigo-50",
      to: "/projects",
    },
    {
      label: "Active Projects",
      value: metrics.activeProjects,
      sub: "In progress & review",
      icon: Sparkles,
      color: "text-violet-600 bg-violet-50",
      to: "/projects",
    },
    {
      label: "Completed Projects",
      value: metrics.completedProjects,
      sub: `${metrics.completedTasks}/${metrics.totalTasks} tasks done`,
      icon: CheckCircle2,
      color: "text-emerald-600 bg-emerald-50",
      to: "/projects",
    },
    {
      label: "Overdue Tasks",
      value: metrics.overdueTasks,
      sub: "Needs attention",
      icon: AlertTriangle,
      color:
        metrics.overdueTasks > 0
          ? "text-rose-600 bg-rose-50"
          : "text-slate-600 bg-slate-100",
      to: "/tasks",
    },
    {
      label: "Pending Approvals",
      value: metrics.pendingApprovals,
      sub: "Awaiting client sign-off",
      icon: Clock,
      color: "text-amber-600 bg-amber-50",
      to: "/approvals",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0F172A]">
            Workspace Overview
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Real-time delivery health, client approvals, and MCP activity from
            MongoDB.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <Link
            to="/settings"
            className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
          >
            Connect Claude MCP
          </Link>
          <Link
            to="/projects"
            className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-sm transition-colors"
          >
            + New Project
          </Link>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <Link
              key={kpi.label}
              to={kpi.to}
              className="group bg-white rounded-2xl border border-slate-200/80 p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:border-indigo-200 hover:shadow-md transition-all"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500">
                  {kpi.label}
                </span>
                <div className={`p-2 rounded-xl ${kpi.color}`}>
                  <Icon className="w-4 h-4" />
                </div>
              </div>
              <div className="mt-3 text-2xl font-bold text-[#0F172A]">
                {kpi.value}
              </div>
              <div className="mt-1 text-xs text-slate-500 flex items-center justify-between">
                <span>{kpi.sub}</span>
                <ArrowUpRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 text-indigo-600 transition-opacity" />
              </div>
            </Link>
          );
        })}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Project Progress Chart */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/80 p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-base font-semibold text-[#0F172A]">
                Project Progress
              </h2>
              <p className="text-xs text-slate-500">
                Completion percentage calculated automatically from project tasks
              </p>
            </div>
            <Link
              to="/projects"
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
            >
              View all
            </Link>
          </div>

          {projectProgress.length === 0 ? (
            <p className="text-sm text-slate-500 py-8 text-center">
              No active projects yet. Create one or ask Claude via MCP!
            </p>
          ) : (
            <div className="space-y-4">
              {projectProgress.map((p) => (
                <Link
                  key={p.id}
                  to={`/projects/${p.id}`}
                  className="block group"
                >
                  <div className="flex items-center justify-between text-sm mb-1.5">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-semibold text-[#0F172A] group-hover:text-indigo-600 truncate">
                        {p.name}
                      </span>
                      <span className="text-xs text-slate-400 shrink-0">
                        • {p.client}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="text-xs text-slate-500 hidden sm:inline">
                        {formatCurrency(p.budget, p.currency)}
                      </span>
                      <span className="text-xs font-semibold text-[#0F172A] w-9 text-right">
                        {p.completionPercentage}%
                      </span>
                    </div>
                  </div>
                  <div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        p.completionPercentage === 100
                          ? "bg-emerald-500"
                          : "bg-gradient-to-r from-indigo-600 to-violet-500"
                      }`}
                      style={{ width: `${p.completionPercentage}%` }}
                    />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Task Breakdown Chart */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)] flex flex-col justify-between">
          <div>
            <h2 className="text-base font-semibold text-[#0F172A]">
              Task Pipeline
            </h2>
            <p className="text-xs text-slate-500 mb-5">
              Distribution across Kanban stages
            </p>

            {/* Stacked Bar */}
            <div className="h-3.5 w-full rounded-full overflow-hidden flex bg-slate-100 mb-6">
              <div
                className="bg-slate-400 transition-all"
                style={{
                  width: `${(taskStatusCounts["To Do"] / totalTaskDist) * 100}%`,
                }}
              />
              <div
                className="bg-indigo-500 transition-all"
                style={{
                  width: `${(taskStatusCounts["In Progress"] / totalTaskDist) * 100}%`,
                }}
              />
              <div
                className="bg-amber-400 transition-all"
                style={{
                  width: `${(taskStatusCounts["In Review"] / totalTaskDist) * 100}%`,
                }}
              />
              <div
                className="bg-emerald-500 transition-all"
                style={{
                  width: `${(taskStatusCounts.Completed / totalTaskDist) * 100}%`,
                }}
              />
            </div>

            <div className="space-y-3">
              {[
                { label: "To Do", color: "bg-slate-400", count: taskStatusCounts["To Do"] },
                {
                  label: "In Progress",
                  color: "bg-indigo-500",
                  count: taskStatusCounts["In Progress"],
                },
                {
                  label: "In Review",
                  color: "bg-amber-400",
                  count: taskStatusCounts["In Review"],
                },
                {
                  label: "Completed",
                  color: "bg-emerald-500",
                  count: taskStatusCounts.Completed,
                },
              ].map((row) => (
                <div
                  key={row.label}
                  className="flex items-center justify-between text-sm"
                >
                  <div className="flex items-center gap-2.5">
                    <span className={`w-2.5 h-2.5 rounded-full ${row.color}`} />
                    <span className="text-slate-600">{row.label}</span>
                  </div>
                  <span className="font-semibold text-[#0F172A]">
                    {row.count}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <Link
            to="/tasks"
            className="mt-6 block text-center py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
          >
            Open Kanban Board
          </Link>
        </div>
      </div>

      {/* Bottom 3-column grid: Upcoming Deadlines, Milestones, Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Upcoming Deadlines */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-[#0F172A]">
              Upcoming Deadlines
            </h2>
            <Clock className="w-4 h-4 text-slate-400" />
          </div>
          {data.upcomingDeadlines.length === 0 ? (
            <p className="text-sm text-slate-500 py-6 text-center">
              No upcoming deadlines.
            </p>
          ) : (
            <div className="space-y-3">
              {data.upcomingDeadlines.map((p) => (
                <Link
                  key={p._id}
                  to={`/projects/${p._id}`}
                  className="flex items-center justify-between p-3 rounded-xl bg-slate-50/70 hover:bg-indigo-50/50 border border-slate-100 transition-colors"
                >
                  <div className="min-w-0 pr-3">
                    <div className="text-sm font-semibold text-[#0F172A] truncate">
                      {p.name}
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5">
                      Due {formatDate(p.deadline)}
                    </div>
                  </div>
                  <StatusBadge value={p.status} />
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Upcoming Milestones */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-[#0F172A]">
              Upcoming Milestones
            </h2>
            <Flag className="w-4 h-4 text-slate-400" />
          </div>
          {data.upcomingMilestones.length === 0 ? (
            <p className="text-sm text-slate-500 py-6 text-center">
              No milestones due in the next 14 days.
            </p>
          ) : (
            <div className="space-y-3">
              {data.upcomingMilestones.map((m) => (
                <div
                  key={m._id}
                  className="flex items-center justify-between p-3 rounded-xl bg-slate-50/70 border border-slate-100"
                >
                  <div className="min-w-0 pr-3">
                    <div className="text-sm font-semibold text-[#0F172A] truncate">
                      {m.title}
                    </div>
                    <div className="text-xs text-slate-500 truncate mt-0.5">
                      {typeof m.projectId === "object" ? m.projectId?.name : ""} •{" "}
                      {formatDate(m.deadline)}
                    </div>
                  </div>
                  <StatusBadge value={m.status} />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Activity */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-[#0F172A]">
              Recent Activity
            </h2>
            <ActivityIcon className="w-4 h-4 text-slate-400" />
          </div>
          {data.recentActivity.length === 0 ? (
            <p className="text-sm text-slate-500 py-6 text-center">
              No activity recorded yet.
            </p>
          ) : (
            <div className="space-y-3">
              {data.recentActivity.slice(0, 6).map((act) => (
                <div
                  key={act._id}
                  className="p-3 rounded-xl bg-slate-50/70 border border-slate-100"
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-[11px] font-semibold text-slate-700 truncate">
                      {act.actorName}
                    </span>
                    <StatusBadge value={act.actorSource} />
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {act.summary}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
