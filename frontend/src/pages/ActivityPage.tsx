import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Activity as ActivityIcon } from "lucide-react";
import { apiFetch } from "../lib/api";
import type { ActivityLog } from "../types";
import { StatusBadge } from "../components/StatusBadge";

export function ActivityPage() {
  const [activity, setActivity] = useState<ActivityLog[]>([]);
  const [entityFilter, setEntityFilter] = useState("all");
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const qs =
        entityFilter !== "all" ? `?entityType=${entityFilter}&limit=100` : "?limit=100";
      const res = await apiFetch<{ activity: ActivityLog[] }>(`/activity${qs}`);
      setActivity(res.activity);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [entityFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0F172A]">
            Activity History
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Complete audit log across RelayDesk Web, Claude MCP tool calls, and
            Client Portal actions.
          </p>
        </div>

        <select
          value={entityFilter}
          onChange={(e) => setEntityFilter(e.target.value)}
          className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700"
        >
          <option value="all">All Events</option>
          <option value="project">Projects</option>
          <option value="task">Tasks</option>
          <option value="milestone">Milestones</option>
          <option value="client">Clients</option>
          <option value="deliverable">Client Updates</option>
          <option value="approval">Approvals</option>
        </select>
      </div>

      {loading ? (
        <div className="h-64 bg-white rounded-2xl border animate-pulse" />
      ) : activity.length === 0 ? (
        <div className="bg-white rounded-2xl border p-12 text-center text-sm text-slate-500">
          No activity logs found.
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200/80 divide-y divide-slate-100">
          {activity.map((act) => {
            const proj =
              typeof act.projectId === "object" ? act.projectId : undefined;
            return (
              <div
                key={act._id}
                className="p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70"
              >
                <div className="flex items-start gap-3">
                  <div className="p-2 rounded-xl bg-slate-100 text-slate-600 mt-0.5">
                    <ActivityIcon className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-[#0F172A]">
                      {act.summary}
                    </p>
                    <div className="mt-1 flex items-center gap-2 flex-wrap text-xs text-slate-500">
                      <span className="font-medium text-slate-700">
                        {act.actorName}
                      </span>
                      <span>•</span>
                      <span>{new Date(act.createdAt).toLocaleString()}</span>
                      {proj?.name && (
                        <>
                          <span>•</span>
                          <Link
                            to={`/projects/${proj._id}`}
                            className="text-indigo-600 font-medium hover:underline"
                          >
                            {proj.name}
                          </Link>
                        </>
                      )}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <StatusBadge value={act.entityType} />
                  <StatusBadge value={act.actorSource} />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
