import { useEffect, useState } from "react";
import { Check, Copy, KeyRound, PlugZap, RefreshCw, Terminal } from "lucide-react";
import { apiFetch } from "../lib/api";
import { useAuth } from "../context/AuthContext";

interface SettingsData {
  profile: {
    name: string;
    email: string;
    agencyName: string;
    title: string;
    role: string;
  };
  mcp: {
    endpoint: string;
    tokenEndpoint: string;
    apiKey: string;
    transport: string;
    sdkPackage: string;
  };
}

const MCP_TOOLS = [
  "create_project",
  "list_projects",
  "update_project",
  "create_task",
  "list_tasks",
  "update_task",
  "create_milestone",
  "create_client",
  "create_client_update",
  "submit_for_approval",
  "record_approval",
  "get_project_summary",
];

export function SettingsPage() {
  const { refreshUser } = useAuth();
  const [data, setData] = useState<SettingsData | null>(null);
  const [name, setName] = useState("");
  const [agencyName, setAgencyName] = useState("");
  const [title, setTitle] = useState("");
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState("");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const load = async () => {
    const res = await apiFetch<SettingsData>("/settings");
    setData(res);
    setName(res.profile.name);
    setAgencyName(res.profile.agencyName);
    setTitle(res.profile.title);
  };

  useEffect(() => {
    void load();
  }, []);

  const copyText = (id: string, value: string) => {
    void navigator.clipboard.writeText(value);
    setCopiedKey(id);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedMsg("");
    try {
      await apiFetch("/settings/profile", {
        method: "PATCH",
        body: JSON.stringify({ name, agencyName, title }),
      });
      await refreshUser();
      await load();
      setSavedMsg("Profile updated.");
    } finally {
      setSaving(false);
    }
  };

  const handleRotateKey = async () => {
    if (
      !window.confirm(
        "Rotate your MCP API key? Existing Claude connections using the old key will need to be updated."
      )
    ) {
      return;
    }
    await apiFetch("/settings/mcp-key/rotate", { method: "POST" });
    await load();
  };

  if (!data) {
    return <div className="h-64 bg-white rounded-2xl border animate-pulse" />;
  }

  const claudeDesktopSnippet = JSON.stringify(
    {
      mcpServers: {
        relaydesk: {
          command: "npx",
          args: [
            "mcp-remote",
            data.mcp.endpoint,
            "--header",
            `Authorization: Bearer ${data.mcp.apiKey}`,
          ],
        },
      },
    },
    null,
    2
  );

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#0F172A]">
          Settings & Claude MCP Connection
        </h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Manage your agency profile and connect Claude to your live RelayDesk
          Streamable HTTP MCP server.
        </p>
      </div>

      {/* MCP Integration Card */}
      <div className="bg-white rounded-2xl border border-indigo-200/80 p-6 shadow-2xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-indigo-50 text-indigo-600">
              <PlugZap className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#0F172A]">
                Remote MCP Server ({data.mcp.transport})
              </h2>
              <p className="text-xs text-slate-500">
                Built with official {data.mcp.sdkPackage} • Connected directly to
                MongoDB
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            Active & Authenticated
          </span>
        </div>

        {/* Endpoints & API Key */}
        <div className="space-y-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Claude.ai Custom Connector URL (Token-Authenticated URL)
            </label>
            <div className="flex items-center gap-2">
              <input
                readOnly
                value={data.mcp.tokenEndpoint}
                className="flex-1 px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 font-mono text-xs text-slate-700"
              />
              <button
                type="button"
                onClick={() => copyText("tokenUrl", data.mcp.tokenEndpoint)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold"
              >
                {copiedKey === "tokenUrl" ? (
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                Copy
              </button>
            </div>
            <p className="text-[11px] text-slate-500 mt-1">
              In Claude.ai → Settings → Connectors → Add Custom Connector, paste
              this URL directly.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Standard MCP Endpoint (Bearer Auth)
              </label>
              <div className="flex items-center gap-2">
                <input
                  readOnly
                  value={data.mcp.endpoint}
                  className="flex-1 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 font-mono text-xs text-slate-700"
                />
                <button
                  type="button"
                  onClick={() => copyText("endpoint", data.mcp.endpoint)}
                  className="p-2 rounded-xl border border-slate-200 hover:bg-slate-50"
                >
                  {copiedKey === "endpoint" ? (
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                MCP API Key
              </label>
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <KeyRound className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    readOnly
                    value={data.mcp.apiKey}
                    className="w-full pl-8 pr-3 py-2 rounded-xl bg-slate-50 border border-slate-200 font-mono text-xs text-slate-700"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => copyText("apiKey", data.mcp.apiKey)}
                  className="p-2 rounded-xl border border-slate-200 hover:bg-slate-50"
                >
                  {copiedKey === "apiKey" ? (
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => void handleRotateKey()}
                  title="Rotate MCP API Key"
                  className="p-2 rounded-xl border border-slate-200 hover:bg-rose-50 hover:text-rose-600"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Claude Desktop JSON */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700">
              <Terminal className="w-3.5 h-3.5 text-indigo-600" />
              Claude Desktop Configuration (claude_desktop_config.json)
            </span>
            <button
              type="button"
              onClick={() => copyText("json", claudeDesktopSnippet)}
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
            >
              {copiedKey === "json" ? "Copied!" : "Copy JSON"}
            </button>
          </div>
          <pre className="p-3.5 rounded-xl bg-[#0F172A] text-slate-100 text-xs font-mono overflow-x-auto">
            {claudeDesktopSnippet}
          </pre>
        </div>

        {/* Registered Tools */}
        <div>
          <div className="text-xs font-semibold text-slate-700 mb-2">
            Exposed MCP Tools ({MCP_TOOLS.length})
          </div>
          <div className="flex flex-wrap gap-1.5">
            {MCP_TOOLS.map((tool) => (
              <span
                key={tool}
                className="px-2.5 py-1 rounded-lg bg-indigo-50 border border-indigo-100 text-indigo-700 font-mono text-[11px] font-medium"
              >
                {tool}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Agency Profile */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-2xs">
        <h2 className="text-base font-bold text-[#0F172A] mb-4">
          Workspace Profile
        </h2>
        {savedMsg && (
          <div className="mb-4 px-3.5 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-medium">
            {savedMsg}
          </div>
        )}
        <form onSubmit={handleSaveProfile} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Full Name
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Agency Name
              </label>
              <input
                type="text"
                required
                value={agencyName}
                onChange={(e) => setAgencyName(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Role / Title
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Email
              </label>
              <input
                type="email"
                disabled
                value={data.profile.email}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-500 text-sm"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold"
          >
            {saving ? "Saving..." : "Save Profile"}
          </button>
        </form>
      </div>
    </div>
  );
}
