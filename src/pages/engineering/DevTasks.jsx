import { useState, useEffect, useCallback, useMemo } from "react";
import {
  CheckSquare, Plus, Search, RefreshCw,
  AlertTriangle, Edit2, Trash2, X, Calendar, User,
  Layers, Circle, Clock, CheckCircle2, ArrowRight, Flag
} from "lucide-react";
import toast from "react-hot-toast";
import {
  getTasks,
  createTask,
  updateTask,
  deleteTask,
  getProjects,
  getEngineeringMembers,
} from "../../services/engineeringService";

// ── Helpers ───────────────────────────────────────────────────────────────────
const priorityColors = {
  Low:      "bg-gray-100 text-gray-600 border-gray-200",
  Medium:   "bg-blue-100 text-blue-700 border-blue-200",
  High:     "bg-orange-100 text-orange-700 border-orange-200",
  Critical: "bg-red-100 text-red-700 border-red-200",
};

const statusConfig = {
  Backlog:    { label: "Backlog",     color: "text-gray-500",  bg: "bg-gray-50",    icon: <Circle size={14} /> },
  In_Progress:{ label: "In Progress", color: "text-blue-600",  bg: "bg-blue-50",    icon: <Clock size={14} /> },
  In_Review:  { label: "In Review",   color: "text-purple-600",bg: "bg-purple-50",  icon: <ArrowRight size={14} /> },
  Done:       { label: "Done",        color: "text-green-600", bg: "bg-green-50",   icon: <CheckCircle2 size={14} /> },
};

const Avatar = ({ name, size = "w-7 h-7", bg = "bg-blue-600" }) => {
  const initials = (name || "?").split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase();
  return (
    <div className={`${size} rounded-full ${bg} text-white font-bold text-[10px] flex items-center justify-center shrink-0`}>
      {initials}
    </div>
  );
};

// ── Task Card ─────────────────────────────────────────────────────────────────
const TaskCard = ({ task, onEdit, onDelete, onStatusChange }) => {
  const { title, project, assignedTo, priority, status, dueDate, estimatedHours } = task;
  const sc = statusConfig[status] || statusConfig.Backlog;
  const isOverdue = dueDate && new Date(dueDate) < new Date() && status !== "Done";

  return (
    <div className={`bg-white border rounded-2xl p-4 hover:shadow-md transition-shadow space-y-3 ${isOverdue ? "border-red-200" : ""}`}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <h4 className="font-semibold text-slate-800 text-sm leading-tight">{title}</h4>
          {project?.name && (
            <p className="text-xs text-gray-400 mt-0.5 flex items-center gap-1">
              <Layers size={10} /> {project.name} ({project.code})
            </p>
          )}
        </div>
        <div className="flex gap-1 shrink-0">
          <button onClick={() => onEdit(task)} className="p-1 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-blue-600 transition">
            <Edit2 size={13} />
          </button>
          <button onClick={() => onDelete(task)} className="p-1 rounded-lg hover:bg-red-50 text-gray-400 hover:text-red-600 transition">
            <Trash2 size={13} />
          </button>
        </div>
      </div>

      <div className="flex items-center gap-2 flex-wrap">
        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${priorityColors[priority] || priorityColors.Medium}`}>
          <Flag size={8} className="inline mr-0.5" />{priority}
        </span>
        <select
          value={status}
          onChange={(e) => onStatusChange(task._id, e.target.value)}
          className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border cursor-pointer focus:outline-none ${sc.bg} ${sc.color}`}
        >
          {Object.entries(statusConfig).map(([k, v]) => (
            <option key={k} value={k}>{v.label}</option>
          ))}
        </select>
        {estimatedHours > 0 && (
          <span className="text-[10px] text-gray-400">{estimatedHours}h est.</span>
        )}
      </div>

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Avatar name={assignedTo?.fullName} bg="bg-indigo-600" />
          <span className="text-xs text-gray-500 truncate max-w-[100px]">{assignedTo?.fullName || "—"}</span>
        </div>
        {dueDate && (
          <span className={`text-xs font-medium flex items-center gap-1 ${isOverdue ? "text-red-500" : "text-gray-400"}`}>
            <Calendar size={11} />
            {new Date(dueDate).toLocaleDateString("en-IN", { day: "2-digit", month: "short" })}
            {isOverdue && " (Overdue)"}
          </span>
        )}
      </div>
    </div>
  );
};

// ── Kanban Column ─────────────────────────────────────────────────────────────
const KanbanColumn = ({ status, tasks, onEdit, onDelete, onStatusChange }) => {
  const sc = statusConfig[status];
  return (
    <div className="bg-gray-50 rounded-2xl p-4 min-w-[260px] flex-1">
      <div className={`flex items-center gap-2 mb-4`}>
        <span className={sc.color}>{sc.icon}</span>
        <h3 className={`font-bold text-sm ${sc.color}`}>{sc.label}</h3>
        <span className="ml-auto bg-white border text-xs font-bold text-gray-500 rounded-full w-6 h-6 flex items-center justify-center">
          {tasks.length}
        </span>
      </div>
      <div className="space-y-3">
        {tasks.length === 0 ? (
          <div className="text-center py-8 text-gray-300 text-xs">No tasks</div>
        ) : (
          tasks.map((t) => (
            <TaskCard
              key={t._id}
              task={t}
              onEdit={onEdit}
              onDelete={onDelete}
              onStatusChange={onStatusChange}
            />
          ))
        )}
      </div>
    </div>
  );
};

// ── Task Modal ────────────────────────────────────────────────────────────────
const TaskModal = ({ task, projects, members, onClose, onSave }) => {
  const isEdit = !!task?._id;
  const [form, setForm] = useState({
    title: task?.title || "",
    description: task?.description || "",
    projectId: task?.project?._id || "",
    assignedTo: task?.assignedTo?._id || "",
    priority: task?.priority || "Medium",
    status: task?.status || "Backlog",
    dueDate: task?.dueDate ? task.dueDate.slice(0, 10) : "",
    estimatedHours: task?.estimatedHours || "",
  });
  const [saving, setSaving] = useState(false);
  const h = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async (e) => {
    e.preventDefault();
    if (!form.title || !form.projectId || !form.assignedTo) {
      toast.error("Title, Project and Assignee are required");
      return;
    }
    setSaving(true);
    try {
      await onSave(form, task?._id);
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
            <CheckSquare size={20} className="text-blue-600" />
            {isEdit ? "Edit Task" : "Create Task"}
          </h2>
          <button onClick={onClose} className="p-2 rounded-xl hover:bg-gray-100 transition text-gray-500">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={submit} className="p-6 space-y-4">
          <div>
            <label className="text-xs font-semibold text-gray-600 mb-1 block">Task Title *</label>
            <input
              value={form.title}
              onChange={(e) => h("title", e.target.value)}
              placeholder="e.g. Build attendance API endpoint"
              className="w-full border rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold text-gray-600 mb-1 block">Project *</label>
              <select
                value={form.projectId}
                onChange={(e) => h("projectId", e.target.value)}
                className="w-full border rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">— Select Project —</option>
                {projects.map((p) => (
                  <option key={p._id} value={p._id}>{p.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-600 mb-1 block">Assignee *</label>
              <select
                value={form.assignedTo}
                onChange={(e) => h("assignedTo", e.target.value)}
                className="w-full border rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">— Select Member —</option>
                {members.map((m) => (
                  <option key={m._id} value={m._id}>{m.fullName}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-600 mb-1 block">Priority</label>
              <select
                value={form.priority}
                onChange={(e) => h("priority", e.target.value)}
                className="w-full border rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {["Low", "Medium", "High", "Critical"].map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-600 mb-1 block">Status</label>
              <select
                value={form.status}
                onChange={(e) => h("status", e.target.value)}
                className="w-full border rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {Object.entries(statusConfig).map(([k, v]) => (
                  <option key={k} value={k}>{v.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-600 mb-1 block">Due Date</label>
              <input
                type="date"
                value={form.dueDate}
                onChange={(e) => h("dueDate", e.target.value)}
                className="w-full border rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-600 mb-1 block">Est. Hours</label>
              <input
                type="number"
                value={form.estimatedHours}
                onChange={(e) => h("estimatedHours", e.target.value)}
                placeholder="0"
                className="w-full border rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-gray-600 mb-1 block">Description</label>
            <textarea
              value={form.description}
              onChange={(e) => h("description", e.target.value)}
              rows={3}
              placeholder="Task description..."
              className="w-full border rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
            />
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
              {saving ? "Saving..." : isEdit ? "Save Changes" : "Create Task"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// ════════════════════════════════════════════════════════════════════════════
// MAIN PAGE
// ════════════════════════════════════════════════════════════════════════════
const DevTasks = () => {
  const [tasks, setTasks]       = useState([]);
  const [projects, setProjects] = useState([]);
  const [members, setMembers]   = useState([]);
  const [loading, setLoading]   = useState(true);
  const [search, setSearch]     = useState("");
  const [projectFilter, setProjectFilter] = useState("All");
  const [priorityFilter, setPriorityFilter] = useState("All");
  const [view, setView]         = useState("kanban"); // kanban | list
  const [modalOpen, setModalOpen] = useState(false);
  const [editTask, setEditTask] = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const [taskRes, projRes, membRes] = await Promise.all([
        getTasks(),
        getProjects(),
        getEngineeringMembers(),
      ]);
      setTasks(taskRes.data || []);
      setProjects(projRes.data || []);
      setMembers(membRes.data || []);
    } catch (err) {
      console.error(err);
      toast.error("Failed to load tasks");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const filtered = useMemo(() => {
    let list = tasks;
    if (projectFilter !== "All") list = list.filter((t) => t.project?._id === projectFilter);
    if (priorityFilter !== "All") list = list.filter((t) => t.priority === priorityFilter);
    if (search.trim()) list = list.filter((t) => t.title.toLowerCase().includes(search.toLowerCase()));
    return list;
  }, [tasks, projectFilter, priorityFilter, search]);

  const byStatus = useMemo(() => {
    const cols = { Backlog: [], In_Progress: [], In_Review: [], Done: [] };
    filtered.forEach((t) => { if (cols[t.status]) cols[t.status].push(t); });
    return cols;
  }, [filtered]);

  const handleSave = async (form, id) => {
    try {
      if (id) {
        const res = await updateTask(id, form);
        toast.success(res.message || "Task updated");
      } else {
        const res = await createTask(form);
        toast.success(res.message || "Task created");
      }
      await fetchAll();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to save task");
      throw err;
    }
  };

  const handleStatusChange = async (id, newStatus) => {
    try {
      await updateTask(id, { status: newStatus });
      setTasks((prev) => prev.map((t) => t._id === id ? { ...t, status: newStatus } : t));
    } catch {
      toast.error("Failed to update status");
    }
  };

  const handleDelete = async () => {
    if (!deleteConfirm) return;
    setDeleting(true);
    try {
      await deleteTask(deleteConfirm._id);
      toast.success("Task deleted");
      setDeleteConfirm(null);
      await fetchAll();
    } catch {
      toast.error("Failed to delete task");
    } finally {
      setDeleting(false);
    }
  };

  const openCreate = () => { setEditTask(null); setModalOpen(true); };
  const openEdit   = (t)  => { setEditTask(t);  setModalOpen(true); };

  // Summary
  const summary = {
    total:      tasks.length,
    inProgress: tasks.filter((t) => t.status === "In_Progress").length,
    done:       tasks.filter((t) => t.status === "Done").length,
    critical:   tasks.filter((t) => t.priority === "Critical" && t.status !== "Done").length,
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-indigo-600 to-purple-700 rounded-2xl px-6 py-5 text-white">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-black tracking-tight flex items-center gap-2">
              <CheckSquare size={26} /> Dev Tasks — Engineering Board
            </h1>
            <p className="text-indigo-100 text-sm mt-1">Real-time task tracking from your database.</p>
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
              className="bg-white text-indigo-600 font-bold px-4 py-2 rounded-xl flex items-center gap-2 text-sm hover:bg-indigo-50 transition"
            >
              <Plus size={16} /> New Task
            </button>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Total Tasks",   value: summary.total,      color: "text-slate-800" },
          { label: "In Progress",   value: summary.inProgress, color: "text-blue-600"  },
          { label: "Completed",     value: summary.done,       color: "text-green-600" },
          { label: "Critical Open", value: summary.critical,   color: "text-red-600"   },
        ].map((s, i) => (
          <div key={i} className="bg-white rounded-2xl border p-4">
            <p className="text-xs text-gray-400 font-semibold uppercase">{s.label}</p>
            <h3 className={`text-3xl font-black mt-1 ${s.color}`}>{s.value}</h3>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border p-4 flex flex-col sm:flex-row gap-3 items-start sm:items-center">
        <div className="relative flex-1 max-w-xs">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search tasks..."
            className="w-full pl-9 pr-3 py-2 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
        <select
          value={projectFilter}
          onChange={(e) => setProjectFilter(e.target.value)}
          className="border rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
        >
          <option value="All">All Projects</option>
          {projects.map((p) => <option key={p._id} value={p._id}>{p.name}</option>)}
        </select>
        <select
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value)}
          className="border rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
        >
          <option value="All">All Priorities</option>
          {["Low", "Medium", "High", "Critical"].map((p) => <option key={p} value={p}>{p}</option>)}
        </select>
        <div className="ml-auto flex gap-1">
          <button
            onClick={() => setView("kanban")}
            className={`px-3 py-2 rounded-xl text-xs font-semibold border transition ${view === "kanban" ? "bg-indigo-600 text-white border-indigo-600" : "text-gray-500 border-gray-200"}`}
          >
            Kanban
          </button>
          <button
            onClick={() => setView("list")}
            className={`px-3 py-2 rounded-xl text-xs font-semibold border transition ${view === "list" ? "bg-indigo-600 text-white border-indigo-600" : "text-gray-500 border-gray-200"}`}
          >
            List
          </button>
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <div className="flex items-center justify-center py-24">
          <div className="flex flex-col items-center gap-3">
            <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
            <p className="text-gray-400 text-sm font-medium">Loading tasks...</p>
          </div>
        </div>
      ) : tasks.length === 0 ? (
        <div className="bg-white rounded-2xl border flex flex-col items-center justify-center py-20 text-center">
          <div className="w-20 h-20 rounded-2xl bg-indigo-50 flex items-center justify-center mb-4">
            <CheckSquare size={36} className="text-indigo-400" />
          </div>
          <h3 className="text-lg font-bold text-gray-800 mb-2">No Tasks Yet</h3>
          <p className="text-sm text-gray-500 max-w-xs mb-6">
            Create tasks and assign them to team members. Data is pulled live from MongoDB.
          </p>
          <button onClick={openCreate} className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold px-5 py-2.5 rounded-xl flex items-center gap-2 transition">
            <Plus size={18} /> Create Task
          </button>
        </div>
      ) : view === "kanban" ? (
        <div className="flex gap-4 overflow-x-auto pb-4">
          {Object.keys(statusConfig).map((s) => (
            <KanbanColumn
              key={s}
              status={s}
              tasks={byStatus[s] || []}
              onEdit={openEdit}
              onDelete={setDeleteConfirm}
              onStatusChange={handleStatusChange}
            />
          ))}
        </div>
      ) : (
        <div className="bg-white rounded-2xl border overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b">
              <tr>
                {["Task", "Project", "Assignee", "Priority", "Status", "Due Date", ""].map((h) => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {filtered.length === 0 ? (
                <tr><td colSpan={7} className="text-center py-10 text-gray-400 text-sm">No tasks match your filters</td></tr>
              ) : filtered.map((t) => {
                const sc = statusConfig[t.status] || statusConfig.Backlog;
                const isOverdue = t.dueDate && new Date(t.dueDate) < new Date() && t.status !== "Done";
                return (
                  <tr key={t._id} className="hover:bg-gray-50 transition">
                    <td className="px-4 py-3 font-medium text-slate-800 max-w-[200px] truncate">{t.title}</td>
                    <td className="px-4 py-3 text-gray-500 text-xs">{t.project?.name || "—"}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <Avatar name={t.assignedTo?.fullName} size="w-6 h-6" />
                        <span className="text-xs text-gray-600">{t.assignedTo?.fullName || "—"}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${priorityColors[t.priority] || priorityColors.Medium}`}>
                        {t.priority}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={t.status}
                        onChange={(e) => handleStatusChange(t._id, e.target.value)}
                        className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border cursor-pointer focus:outline-none ${sc.bg} ${sc.color}`}
                      >
                        {Object.entries(statusConfig).map(([k, v]) => (
                          <option key={k} value={k}>{v.label}</option>
                        ))}
                      </select>
                    </td>
                    <td className={`px-4 py-3 text-xs ${isOverdue ? "text-red-500 font-semibold" : "text-gray-400"}`}>
                      {t.dueDate ? new Date(t.dueDate).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "—"}
                      {isOverdue && " ⚠"}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex gap-1">
                        <button onClick={() => openEdit(t)} className="p-1 rounded hover:bg-gray-100 text-gray-400 hover:text-blue-600 transition">
                          <Edit2 size={13} />
                        </button>
                        <button onClick={() => setDeleteConfirm(t)} className="p-1 rounded hover:bg-red-50 text-gray-400 hover:text-red-600 transition">
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Task Modal */}
      {modalOpen && (
        <TaskModal
          task={editTask}
          projects={projects}
          members={members}
          onClose={() => setModalOpen(false)}
          onSave={handleSave}
        />
      )}

      {/* Delete Confirm */}
      {deleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6 text-center space-y-4">
            <div className="w-14 h-14 bg-red-100 rounded-2xl flex items-center justify-center mx-auto">
              <Trash2 size={28} className="text-red-600" />
            </div>
            <div>
              <h3 className="font-bold text-slate-800 text-lg">Delete Task?</h3>
              <p className="text-sm text-gray-500 mt-1">"{deleteConfirm.title}" will be permanently deleted.</p>
            </div>
            <div className="flex gap-3">
              <button onClick={() => setDeleteConfirm(null)} className="flex-1 border rounded-xl py-2.5 text-sm font-semibold text-gray-600 hover:bg-gray-50 transition">Cancel</button>
              <button onClick={handleDelete} disabled={deleting} className="flex-1 bg-red-600 hover:bg-red-700 text-white rounded-xl py-2.5 text-sm font-semibold transition disabled:opacity-60">
                {deleting ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DevTasks;
