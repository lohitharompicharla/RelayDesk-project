import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, CheckCircle2, PlugZap, ShieldCheck } from "lucide-react";
import { Logo } from "../components/Logo";
import { useAuth } from "../context/AuthContext";

export function LoginPage() {
  const { login, register } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [agencyName, setAgencyName] = useState("");
  const [email, setEmail] = useState("demo@relaydesk.io");
  const [password, setPassword] = useState("RelayDesk2026!");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      if (mode === "login") {
        await login(email, password);
      } else {
        await register(name, email, password, agencyName);
      }
      navigate("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = () => {
    setMode("login");
    setEmail("demo@relaydesk.io");
    setPassword("RelayDesk2026!");
    setError("");
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col lg:flex-row">
      {/* Left Brand / Value Panel */}
      <div className="lg:w-1/2 bg-[#0F172A] text-white p-8 sm:p-12 lg:p-16 flex flex-col justify-between">
        <div>
          <div className="inline-flex items-center gap-2.5 px-3 py-1.5 rounded-full bg-indigo-500/15 border border-indigo-400/25 text-indigo-300 text-xs font-medium mb-8">
            <PlugZap className="w-3.5 h-3.5" />
            Powered by Model Context Protocol (MCP)
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight leading-tight">
            From project creation to client approval —{" "}
            <span className="text-indigo-400">everything in one place.</span>
          </h1>
          <p className="mt-4 text-slate-300 text-base max-w-lg leading-relaxed">
            RelayDesk is the client delivery workspace built for agencies and
            freelancers. Instruct Claude in plain English to create projects,
            milestones, and tasks — while your team and clients collaborate in a
            permanent, structured dashboard.
          </p>
        </div>

        <div className="mt-12 space-y-4">
          {[
            "Zero AI API markup — bring your own Claude subscription via MCP",
            "Real-time two-way sync between Claude and your MongoDB workspace",
            "Shareable, revocable Client Approval Portal for fast sign-offs",
          ].map((item) => (
            <div key={item} className="flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-indigo-400 shrink-0 mt-0.5" />
              <span className="text-sm text-slate-200">{item}</span>
            </div>
          ))}
        </div>

        <div className="mt-12 pt-6 border-t border-slate-800 flex items-center gap-2 text-xs text-slate-400">
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          <span>Built for freelancers, web studios, and consulting teams</span>
        </div>
      </div>

      {/* Right Auth Form */}
      <div className="lg:w-1/2 flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200/80 shadow-sm p-8">
          <div className="mb-7">
            <Logo size="lg" />
            <h2 className="mt-6 text-xl font-bold text-[#0F172A]">
              {mode === "login"
                ? "Sign in to your workspace"
                : "Create your agency workspace"}
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              {mode === "login"
                ? "Access projects, tasks, client approvals, and your MCP endpoint."
                : "Set up RelayDesk for your studio in seconds."}
            </p>
          </div>

          {error && (
            <div className="mb-4 px-4 py-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === "register" && (
              <>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Lohitha Rompicherla"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Agency / Studio Name
                  </label>
                  <input
                    type="text"
                    required
                    value={agencyName}
                    onChange={(e) => setAgencyName(e.target.value)}
                    placeholder="RelayDesk Studio"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                  />
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Work Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@agency.com"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-sm font-semibold shadow-sm transition-colors"
            >
              {submitting
                ? "Please wait..."
                : mode === "login"
                  ? "Sign In"
                  : "Create Workspace"}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="mt-5 p-3.5 rounded-xl bg-indigo-50/70 border border-indigo-100 flex items-center justify-between gap-3">
            <div className="text-xs text-slate-600">
              <div className="font-semibold text-indigo-950">
                Demo Agency Account
              </div>
              <div className="font-mono text-[11px] text-indigo-700 mt-0.5">
                demo@relaydesk.io / RelayDesk2026!
              </div>
            </div>
            <button
              type="button"
              onClick={fillDemo}
              className="px-3 py-1.5 rounded-lg bg-white border border-indigo-200 text-xs font-semibold text-indigo-700 hover:bg-indigo-50 shrink-0"
            >
              Use Demo
            </button>
          </div>

          <div className="mt-6 text-center text-xs text-slate-500">
            {mode === "login" ? (
              <>
                New to RelayDesk?{" "}
                <button
                  type="button"
                  onClick={() => setMode("register")}
                  className="font-semibold text-indigo-600 hover:text-indigo-700"
                >
                  Create an account
                </button>
              </>
            ) : (
              <>
                Already have an account?{" "}
                <button
                  type="button"
                  onClick={() => setMode("login")}
                  className="font-semibold text-indigo-600 hover:text-indigo-700"
                >
                  Sign in
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
