import { useState, useEffect, useCallback, useMemo } from "react";
import {
  FolderKanban, Plus, Search, Filter, RefreshCw,
  CheckCircle2, Clock, AlertTriangle, Zap, ChevronDown,
  Edit2, Trash2, X, Calendar, Users, TrendingUp, Circle,
  BarChart2, Layers
} from "lucide-react";
import toast from "react-hot-toast";
import {
  getProjects,
  createProject,
  updateProject,
  deleteProject,
  getEngineeringMembers,
} from "../../services/engineeringService";

// ── Status pill colours ───────────────────────────────────────────────────────
const pillColors = {
  "On Track":  "bg-green-100 text-green-700 border border-green-200",
  "At Risk":   "bg-yellow-100 text-yellow-700 border border-yellow-200",
  "Delayed":   "bg-red-100 text-red-700 border border-red-200",
  "On Hold":   "bg-gray-100 text-gray-600 border border-gray-200",
};

const statusOptions = ["Planning", "Active", "On_Hold", "Completed", "Cancelled"];
const statusLabels  = { Planning: "Planning", Active: "Active", On_Hold: "On Hold", Completed: "Completed", Cancelled: "Cancelled" };

// ── Progress bar ─────────────────────────────────────────────────────────────
const ProgressBar = ({ pct, color = "bg-blue-500" }) => (
  <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
    <div
      className={`h-full ${color} rounded-full transition-all`}
      style={{ width: `${Math.min(pct, 100)}%` }}
    />
  </div>
);

// ── Avatar initials ───────────────────────────────────────────────────────────
const Avatar = ({ name, size = "w-8 h-8", textSize = "text-xs", bg = "bg-blue-600" }) => {
  const initials = (name || "?").split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase();
  return (
    <div className={`${size} rounded-full ${bg} text-white font-bold ${textSize} flex items-center justify-center shrink-0`}>
      {initials}
    </div>
  );
};

// ── Empty State ───────────────────────────────────────────────────────────────
const EmptyState = ({ onAdd }) => (
  <div className="flex flex-col items-center justify-center py-20 text-center">
    <div className="w-20 h-20 rounded-2xl bg-blue-50 flex items-center justify-center mb-4">
      <FolderKanban size={36} className="text-blue-400" />
    </div>
    <h3 className="text-lg font-bold text-gray-800 mb-2">No Projects Yet</h3>
    <p className="text-sm text-gray-500 max-w-xs mb-6">
      Start by creating your first engineering project. All data is pulled live from your database.
    </p>
    <button
      onClick={onAdd}
      className="bg-blue-600 hover:bg-blue-700 text-white font-semibold px-5 py-2.5 rounded-xl flex items-center gap-2 transition"
    >
      <Plus size={18} /> Create Project
    </button>
  </div>
);

// ── Project Card ─────────────────────────────────────────────────────────────
const ProjectCard = ({ project, onEdit, onDelete }) => {
  const { name, code, manager, statusPill, progressPct, taskStats, storyPoints, blockers, endDate } = project;
  const barColor =
    statusPill === "Delayed" ? "bg-red-500" :
    statusPill === "At Risk" ? "bg-yellow-500" :
    "bg-blue-500";

  const daysLeft = endDate
    ? Math.ceil((new Date(endDate) - new Date()) / 86400000)
    : null;

  return (
    <div className="bg-white border rounded-2xl p-5 hover:shadow-md transition-shadow space-y-4">
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="font-bold text-slate-900 text-sm leading-tight truncate">{name}</h3>
            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${pillColors[statusPill] || "bg-gray-100 text-gray-600"}`}>
              {statusPill}
            </span>
          </div>
          <p className="text-xs text-gray-400 mt-0.5">Repo: {code.toLowerCase()}</p>
        </div>
        <div className="flex gap-1 shrink-0">
          <button onClick={() => onEdit(project)} className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-blue-600 transition">
            <Edit2 size={14} />
          </button>
          <button onClick={() => onDelete(project)} className="p-1.5 rounded-lg hover:bg-red-50 text-gray-400 hover:text-red-600 transition">
            <Trash2 size={14} />
          </button>
        </div>
      </div>

      {/* Progress */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs">
          <span className="text-gray-500 font-medium">
            {storyPoints.completed} / {storyPoints.total} pts
          </span>
          <span className="font-bold text-slate-800">{progressPct}%</span>
        </div>
        <ProgressBar pct={progressPct} color={barColor} />
        <p className="text-[10px] text-gray-400">
          To Do {taskStats.backlog} &bull; In Progress {taskStats.inProgress} &bull; In Review {taskStats.inReview} &bull; Done {taskStats.done}
        </p>
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between pt-1">
        <div className="flex items-center gap-2">
          <Avatar name={manager?.fullName} size="w-7 h-7" textSize="text-[10px]" />
          <span className="text-xs text-gray-500 truncate max-w-[100px]">{manager?.fullName || "—"}</span>
        </div>
        <div className="flex items-center gap-3">
          {daysLeft !== null && (
            <span className={`text-xs font-medium flex items-center gap-1 ${daysLeft < 0 ? "text-red-500" : daysLeft < 7 ? "text-yellow-600" : "text-gray-500"}`}>
              <Calendar size={12} />
              {daysLeft < 0 ? `${Math.abs(daysLeft)}d overdue` : `${daysLeft}d left`}
            </span>
          )}
          {blockers > 0 && (
            <span className="text-xs text-red-600 font-semibold flex items-center gap-1">
              <AlertTriangle size={12} /> {blockers} Blocker{blockers > 1 ? "s" : ""}
            </span>
          )}
          {blockers === 0 && (
            <span className="text-xs text-gray-400">0 Blockers</span>
          )}
        </div>
      </div>
    </div>
  );
};

// ── Project Modal ─────────────────────────────────────────────────────────────
const ProjectModal = ({ project, members, onClose, onSave }) => {
  const isEdit = !!project?._id;
  const [form, setForm] = useState({
    name: project?.name || "",
    code: project?.code || "",
    description: project?.description || "",
    status: project?.status || "Planning",
    startDate: project?.startDate ? project.startDate.slice(0, 10) : "",
    endDate: project?.endDate ? project.endDate.slice(0, 10) : "",
    budgetAllocated: project?.budgetAllocated || "",
    managerId: project?.manager?._id || "",
  });
  const [saving, setSaving] = useState(false);

  const handle = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async (e) => {
    e.preventDefault();
    if (!form.name || !form.code || !form.startDate) {
      toast.error("Name, Code and Start Date are required");
      return;
    }
    setSaving(true);
    try {
      await onSave(form, project?._id);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-6 border-b">
          <h2 className="font-bold text-slate-800 text-lg flex items-center gap-2">
            <FolderKanban size={20} className="text-blue-600" />
            {isEdit ? "Edit Project" : "Create Project"}
          </h2>
          <button onClick={onClose} className="p-2 rounded-xl hover:bg-gray-100 transition text-gray-500">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={submit} className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="text-xs font-semibold text-gray-600 mb-1 block">Project Name *</label>
              <input
                value={form.name}
                onChange={(e) => handle("name", e.target.value)}
                placeholder="e.g. Noteswift Attendance Engine"
                className="w-full border rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-600 mb-1 block">Code *</label>
              <input
                value={form.code}
                onChange={(e) => handle("code", e.target.value.toUpperCase())}
                placeholder="e.g. ATTEND-ENG"
                className="w-full border rounded-xl px-3 py-2.5 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-600 mb-1 block">Status</label>
              <select
                value={form.status}
                onChange={(e) => handle("status", e.target.value)}
                className="w-full border rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {statusOptions.map((s) => (
                  <option key={s} value={s}>{statusLabels[s]}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-600 mb-1 block">Start Date *</label>
              <input
                type="date"
                value={form.startDate}
                onChange={(e) => handle("startDate", e.target.value)}
                className="w-full border rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-600 mb-1 block">End Date</label>
              <input
                type="date"
                value={form.endDate}
                onChange={(e) => handle("endDate", e.target.value)}
                className="w-full border rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-600 mb-1 block">Budget (₹)</label>
              <input
                type="number"
                value={form.budgetAllocated}
                onChange={(e) => handle("budgetAllocated", e.target.value)}
                placeholder="0"
                className="w-full border rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-600 mb-1 block">Tech Lead / Manager</label>
              <select
                value={form.managerId}
                onChange={(e) => handle("managerId", e.target.value)}
                className="w-full border rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">— Select Member —</option>
                {members.map((m) => (
                  <option key={m._id} value={m._id}>{m.fullName} ({m.designation || m.role})</option>
                ))}
              </select>
            </div>
            <div className="col-span-2">
              <label className="text-xs font-semibold text-gray-600 mb-1 block">Description</label>
              <textarea
                value={form.description}
                onChange={(e) => handle("description", e.target.value)}
                rows={3}
                placeholder="Brief description of the project..."
                className="w-full border rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
              />
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="flex-1 border rounded-xl py-2.5 text-sm font-semibold text-gray-600 hover:bg-gray-50 transition">
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex-1 bg-blue-600 hover:bg-blue-700 text-white rounded-xl py-2.5 text-sm font-semibold transition disabled:opacity-60"
            >
              {saving ? "Saving..." : isEdit ? "Save Changes" : "Create Project"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// ── Stats Cards ───────────────────────────────────────────────────────────────
const StatsRow = ({ projects }) => {
  const active = projects.filter((p) => p.status === "Active").length;
  const onTrack = projects.filter((p) => p.statusPill === "On Track").length;
  const atRisk = projects.filter((p) => p.statusPill === "At Risk" || p.statusPill === "Delayed").length;
  const avgProgress = projects.length
    ? Math.round(projects.reduce((s, p) => s + p.progressPct, 0) / projects.length)
    : 0;
  const upcoming = projects.filter(
    (p) => p.endDate && new Date(p.endDate) > new Date() && Math.ceil((new Date(p.endDate) - new Date()) / 86400000) <= 14
  ).length;

  const cards = [
    { label: "Active Projects", value: active, icon: <FolderKanban size={20} className="text-blue-500" />, sub: `${projects.length} total` },
    { label: "Overall Sprint Health", value: `${avgProgress}%`, icon: <BarChart2 size={20} className="text-green-500" />, sub: `${onTrack} on track` },
    { label: "Sprint Completion Rate", value: `${avgProgress}%`, icon: <TrendingUp size={20} className="text-purple-500" />, sub: "avg across projects" },
    { label: "Upcoming Deadlines", value: upcoming, icon: <Calendar size={20} className="text-orange-500" />, sub: "within 14 days" },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {cards.map((c, i) => (
        <div key={i} className="bg-white rounded-2xl border p-5 space-y-2">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">{i + 1}. {c.label}</p>
            {c.icon}
          </div>
          <h3 className="text-3xl font-black text-slate-900">{c.value}</h3>
          <p className="text-xs text-gray-400">{c.sub}</p>
        </div>
      ))}
    </div>
  );
};

// ════════════════════════════════════════════════════════════════════════════
// MAIN PAGE
// ════════════════════════════════════════════════════════════════════════════
const ProjectsSprints = () => {
  const [projects, setProjects]   = useState([]);
  const [members, setMembers]     = useState([]);
  const [loading, setLoading]     = useState(true);
  const [search, setSearch]       = useState("");
  const [statusFilter, setStatus] = useState("All");
  const [modalOpen, setModalOpen] = useState(false);
  const [editProject, setEditProject] = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [deleting, setDeleting]   = useState(false);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const [projRes, membRes] = await Promise.all([getProjects(), getEngineeringMembers()]);
      setProjects(projRes.data || []);
      setMembers(membRes.data || []);
    } catch (err) {
      console.error(err);
      toast.error("Failed to load projects");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const filtered = useMemo(() => {
    let list = projects;
    if (statusFilter !== "All") list = list.filter((p) => p.status === statusFilter || p.statusPill === statusFilter);
    if (search.trim()) list = list.filter((p) => p.name.toLowerCase().includes(search.toLowerCase()) || p.code.toLowerCase().includes(search.toLowerCase()));
    return list;
  }, [projects, statusFilter, search]);

  const handleSave = async (form, id) => {
    try {
      if (id) {
        const res = await updateProject(id, form);
        toast.success(res.message || "Project updated");
      } else {
        const res = await createProject(form);
        toast.success(res.message || "Project created");
      }
      await fetchAll();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to save project");
      throw err;
    }
  };

  const handleDelete = async () => {
    if (!deleteConfirm) return;
    setDeleting(true);
    try {
      await deleteProject(deleteConfirm._id);
      toast.success("Project deleted");
      setDeleteConfirm(null);
      await fetchAll();
    } catch {
      toast.error("Failed to delete project");
    } finally {
      setDeleting(false);
    }
  };

  const openCreate = () => { setEditProject(null); setModalOpen(true); };
  const openEdit   = (p)  => { setEditProject(p);  setModalOpen(true); };

  return (
    <div className="space-y-6">
      {/* ── Header ── */}
      <div className="bg-gradient-to-r from-blue-600 to-blue-700 rounded-2xl px-6 py-5 text-white">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-black tracking-tight flex items-center gap-2">
              <FolderKanban size={26} /> Engineering Portfolio: Projects &amp; Sprints
            </h1>
            <p className="text-blue-100 text-sm mt-1">High-level delivery command center.</p>
          </div>
          <div className="flex gap-2 shrink-0">
            <button
              onClick={fetchAll}
              className="bg-white/20 hover:bg-white/30 text-white border border-white/30 font-semibold px-4 py-2 rounded-xl flex items-center gap-2 text-sm transition"
            >
              <RefreshCw size={15} /> Refresh
            </button>
            <button
              onClick={openCreate}
              className="bg-white text-blue-600 font-bold px-4 py-2 rounded-xl flex items-center gap-2 text-sm hover:bg-blue-50 transition"
            >
              <Plus size={16} /> Create Project
            </button>
          </div>
        </div>
      </div>

      {/* ── Stats Row ── */}
      {!loading && <StatsRow projects={projects} />}

      {/* ── Filters ── */}
      <div className="bg-white rounded-2xl border p-4 flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
        <div className="relative flex-1 max-w-xs">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search projects or codes..."
            className="w-full pl-9 pr-3 py-2 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div className="flex gap-2 flex-wrap">
          {["All", "Active", "Planning", "On_Hold", "Completed", "On Track", "At Risk", "Delayed"].map((s) => (
            <button
              key={s}
              onClick={() => setStatus(s)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
                statusFilter === s
                  ? "bg-blue-600 text-white border-blue-600"
                  : "bg-white text-gray-600 border-gray-200 hover:border-blue-300 hover:text-blue-600"
              }`}
            >
              {statusLabels[s] || s}
            </button>
          ))}
        </div>
      </div>

      {/* ── Content ── */}
      {loading ? (
        <div className="flex items-center justify-center py-24">
          <div className="flex flex-col items-center gap-3">
            <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
            <p className="text-gray-400 text-sm font-medium">Loading projects from database...</p>
          </div>
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border">
          <EmptyState onAdd={openCreate} />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-2 gap-4">
          {filtered.map((p) => (
            <ProjectCard
              key={p._id}
              project={p}
              onEdit={openEdit}
              onDelete={setDeleteConfirm}
            />
          ))}
        </div>
      )}

      {/* ── Project Modal ── */}
      {modalOpen && (
        <ProjectModal
          project={editProject}
          members={members}
          onClose={() => setModalOpen(false)}
          onSave={handleSave}
        />
      )}

      {/* ── Delete Confirm ── */}
      {deleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6 text-center space-y-4">
            <div className="w-14 h-14 bg-red-100 rounded-2xl flex items-center justify-center mx-auto">
              <Trash2 size={28} className="text-red-600" />
            </div>
            <div>
              <h3 className="font-bold text-slate-800 text-lg">Delete Project?</h3>
              <p className="text-sm text-gray-500 mt-1">
                "{deleteConfirm.name}" and all its tasks will be permanently removed.
              </p>
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => setDeleteConfirm(null)}
                className="flex-1 border rounded-xl py-2.5 text-sm font-semibold text-gray-600 hover:bg-gray-50 transition"
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                disabled={deleting}
                className="flex-1 bg-red-600 hover:bg-red-700 text-white rounded-xl py-2.5 text-sm font-semibold transition disabled:opacity-60"
              >
                {deleting ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProjectsSprints;
