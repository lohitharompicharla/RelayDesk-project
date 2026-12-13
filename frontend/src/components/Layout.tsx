import { useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  FolderKanban,
  CheckSquare,
  Flag,
  Users,
  CheckCircle2,
  Activity,
  Settings,
  LogOut,
  Menu,
  X,
  PlugZap,
} from "lucide-react";
import { Logo } from "./Logo";
import { useAuth } from "../context/AuthContext";

const navItems = [
  { to: "/", label: "Overview", icon: LayoutDashboard, end: true },
  { to: "/projects", label: "Projects", icon: FolderKanban },
  { to: "/tasks", label: "Tasks", icon: CheckSquare },
  { to: "/milestones", label: "Milestones", icon: Flag },
  { to: "/clients", label: "Clients", icon: Users },
  { to: "/approvals", label: "Approvals", icon: CheckCircle2 },
  { to: "/activity", label: "Activity", icon: Activity },
  { to: "/settings", label: "Settings", icon: Settings },
];

export function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white border-r border-slate-200/80">
      <div className="px-5 py-5 border-b border-slate-100 flex items-center justify-between">
        <Logo size="md" showTagline />
        <button
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="px-4 py-3">
        <div className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200/70">
          <div className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
            Workspace
          </div>
          <div className="text-sm font-semibold text-[#0F172A] truncate mt-0.5">
            {user?.agencyName || "RelayDesk Studio"}
          </div>
        </div>
      </div>

      <nav className="flex-1 px-3 py-1 space-y-0.5 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  isActive
                    ? "bg-indigo-50 text-indigo-700 shadow-[inset_0_0_0_1px_rgba(79,70,229,0.14)]"
                    : "text-slate-600 hover:text-[#0F172A] hover:bg-slate-50"
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="p-3 border-t border-slate-100 space-y-2">
        <NavLink
          to="/settings"
          onClick={() => setMobileOpen(false)}
          className="flex items-center gap-2.5 px-3 py-2 rounded-xl bg-violet-50/70 border border-violet-200/70 text-xs font-medium text-violet-700 hover:bg-violet-50 transition-colors"
        >
          <PlugZap className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">MCP Streamable HTTP Ready</span>
        </NavLink>

        <div className="flex items-center justify-between px-2.5 py-2 rounded-xl hover:bg-slate-50">
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-semibold shrink-0"
              style={{ backgroundColor: user?.avatarColor || "#4F46E5" }}
            >
              {user?.name?.slice(0, 2).toUpperCase() || "RD"}
            </div>
            <div className="min-w-0">
              <div className="text-xs font-semibold text-[#0F172A] truncate">
                {user?.name}
              </div>
              <div className="text-[11px] text-slate-500 truncate">
                {user?.email}
              </div>
            </div>
          </div>
          <button
            onClick={handleLogout}
            title="Sign out"
            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F8FAFC]">
      {/* Desktop sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile sidebar overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-50 w-64 h-full">{sidebarContent}</aside>
        </div>
      )}

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="lg:hidden sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200 px-4 py-3 flex items-center justify-between">
          <Logo size="sm" />
          <button
            onClick={() => setMobileOpen(true)}
            className="p-2 rounded-lg text-slate-600 hover:bg-slate-100"
            aria-label="Open menu"
          >
            <Menu className="w-5 h-5" />
          </button>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
