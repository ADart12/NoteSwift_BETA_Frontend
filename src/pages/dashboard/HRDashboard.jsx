import { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import {
  Users,
  UserCheck,
  UserPlus,
  TrendingUp,
  TrendingDown,
  Calendar,
  FileText,
  BarChart3,
  Camera,
  CheckCircle2,
  Clock,
  AlertTriangle,
  ChevronRight,
  Briefcase,
  RefreshCw,
} from "lucide-react";
import { getDashboardSummary, getAttendanceOverview } from "../../services/dashboardSummary";
import { getTodayAttendance } from "../../services/attendenceServices";
import { getEmployees } from "../../services/employeeServies";
import { getMyAttendance } from "../../services/attendenceServices";
import SelfAttendanceModal from "../../components/attendanceCompo/SelfAttendanceModal";
import toast from "react-hot-toast";

// ─── Mini Sparkline (pure CSS bars) ──────────────────────────────────────────
const Sparkline = ({ values = [], color = "#2563eb" }) => {
  const max = Math.max(...values, 1);
  return (
    <div className="flex items-end gap-0.5 h-8">
      {values.map((v, i) => (
        <div
          key={i}
          style={{
            height: `${Math.max(15, (v / max) * 100)}%`,
            backgroundColor: color,
            opacity: i === values.length - 1 ? 1 : 0.4 + (i / values.length) * 0.6,
          }}
          className="w-1.5 rounded-sm flex-1"
        />
      ))}
    </div>
  );
};

// ─── Horizontal progress bar row ─────────────────────────────────────────────
const BarRow = ({ label, value, max, color = "bg-blue-500" }) => {
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0;
  return (
    <div className="flex items-center gap-3">
      <span className="text-xs font-semibold text-slate-600 w-24 shrink-0 truncate">{label}</span>
      <div className="flex-1 bg-slate-100 rounded-full h-2 overflow-hidden">
        <div
          className={`${color} h-2 rounded-full transition-all duration-700`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className="text-xs font-bold text-slate-700 w-6 text-right shrink-0">{value}</span>
    </div>
  );
};

// ─── Stat Metric Card ─────────────────────────────────────────────────────────
const MetricCard = ({ label, value, sub, subColor = "text-emerald-600", trend, sparkValues, sparkColor }) => (
  <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm flex flex-col gap-3">
    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">{label}</p>
    <div className="flex items-end justify-between gap-2">
      <div>
        <h3 className="text-3xl font-extrabold text-slate-900 tracking-tight leading-none">{value}</h3>
        {sub && <p className={`text-xs font-semibold mt-1.5 flex items-center gap-1 ${subColor}`}>{sub}</p>}
      </div>
      {sparkValues && (
        <div className="w-20 opacity-80">
          <Sparkline values={sparkValues} color={sparkColor || "#2563eb"} />
        </div>
      )}
    </div>
  </div>
);

// ─── Main HR Dashboard ────────────────────────────────────────────────────────
const HRDashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [summary, setSummary] = useState(null);
  const [overview, setOverview] = useState([]);
  const [todayAtt, setTodayAtt] = useState([]);
  const [recentEmployees, setRecentEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [myAttendance, setMyAttendance] = useState(null);
  const [attModalOpen, setAttModalOpen] = useState(false);
  const [attMode, setAttMode] = useState("checkIn");

  const greeting = useMemo(() => {
    const h = new Date().getHours();
    if (h < 12) return "Good Morning";
    if (h < 17) return "Good Afternoon";
    return "Good Evening";
  }, []);

  const dateStr = useMemo(() =>
    new Date().toLocaleDateString("en-US", {
      weekday: "long", month: "long", day: "numeric", year: "numeric",
    }), []);

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [sumData, ovData, attData, empData, myAtt] = await Promise.all([
        getDashboardSummary().catch(() => null),
        getAttendanceOverview("10d").catch(() => ({ overview: [] })),
        getTodayAttendance().catch(() => ({ attendance: [] })),
        getEmployees({ limit: 6, page: 1 }).catch(() => ({ employees: [] })),
        getMyAttendance().catch(() => ({ attendance: null })),
      ]);
      setSummary(sumData);
      setOverview(ovData?.overview || []);
      setTodayAtt(attData?.attendance || []);
      setRecentEmployees(empData?.employees || []);
      setMyAttendance(myAtt?.attendance || null);
    } catch (err) {
      console.error("HR Dashboard fetch error:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchAll(); }, []);

  // ── Derived Stats ──────────────────────────────────────────────────────────
  const totalHeadcount = summary?.totalEmployees ?? recentEmployees.length ?? 0;
  const presentToday = todayAtt.filter(a => a.status === "Present" || a.status === "Late").length;
  const lateToday = todayAtt.filter(a => a.status === "Late").length;
  const absentToday = todayAtt.filter(a => a.status === "Absent").length;
  const onLeaveToday = todayAtt.filter(a => a.status === "Leave").length;
  const attendancePct = totalHeadcount > 0
    ? Math.round((presentToday / totalHeadcount) * 100) : 0;

  // Sparkline data from overview
  const presentSpark = overview.slice(-7).map(d => d.present || 0);
  const absentSpark = overview.slice(-7).map(d => d.absent || 0);

  // Department headcount breakdown from recent employees
  const deptCounts = useMemo(() => {
    const map = {};
    recentEmployees.forEach(e => {
      const name = e.department?.name || "Unknown";
      map[name] = (map[name] || 0) + 1;
    });
    return Object.entries(map).sort((a, b) => b[1] - a[1]);
  }, [recentEmployees]);

  const maxDeptCount = deptCounts[0]?.[1] || 1;

  // Attendance breakdown colors
  const deptColors = ["bg-blue-500", "bg-indigo-500", "bg-purple-500", "bg-cyan-500", "bg-teal-500", "bg-green-500"];

  const isCheckedIn = !!myAttendance?.checkIn;
  const isCheckedOut = !!myAttendance?.checkOut;

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-3 text-slate-400">
        <svg className="animate-spin w-8 h-8 text-blue-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
        </svg>
        <span className="text-sm font-semibold">Loading HR Dashboard…</span>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-12">

      {/* ═══════════════════════════════════════════════════════
          TOP HEADER
      ═══════════════════════════════════════════════════════ */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">HR Dashboard</h1>
          <p className="text-sm font-medium text-slate-400 mt-0.5">
            People, attendance, hiring and payroll in one place.
          </p>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          {/* Self-attendance pill */}
          <button
            type="button"
            onClick={() => {
              setAttMode(isCheckedIn && !isCheckedOut ? "checkOut" : "checkIn");
              setAttModalOpen(true);
            }}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs transition shadow-sm border cursor-pointer ${
              !isCheckedIn
                ? "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100"
                : !isCheckedOut
                ? "bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100 animate-pulse"
                : "bg-slate-50 text-slate-500 border-slate-200"
            }`}
          >
            <Camera size={14} />
            <span>
              {!isCheckedIn
                ? "Check In"
                : !isCheckedOut
                ? `Checked In (${myAttendance?.checkIn}) • Check Out`
                : "Shift Complete ✓"}
            </span>
          </button>

          <button
            type="button"
            onClick={fetchAll}
            className="flex items-center gap-1.5 px-3 py-2.5 rounded-xl text-xs font-semibold text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 transition shadow-sm cursor-pointer"
          >
            <RefreshCw size={13} />
            Refresh
          </button>
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════
          GREETING BANNER
      ═══════════════════════════════════════════════════════ */}
      <div className="bg-gradient-to-r from-blue-600 to-indigo-600 rounded-2xl px-6 py-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <p className="text-blue-200 text-xs font-semibold uppercase tracking-widest mb-1">
            {dateStr.toUpperCase()}
          </p>
          <h2 className="text-white text-xl font-bold">
            {greeting}, {user?.fullName?.split(" ")[0] || "HR Manager"} 👋
            {absentToday > 0 && (
              <span className="text-blue-100 font-medium text-base ml-2">
                — {absentToday} absent{onLeaveToday > 0 ? ` and ${onLeaveToday} on leave` : ""} today.
              </span>
            )}
          </h2>
        </div>

        <button
          type="button"
          onClick={() => navigate("/hr/payroll")}
          className="shrink-0 bg-white text-blue-700 font-bold text-xs px-5 py-2.5 rounded-xl hover:bg-blue-50 transition shadow-sm cursor-pointer"
        >
          Run Payroll →
        </button>
      </div>

      {/* ═══════════════════════════════════════════════════════
          ROW 1: FOUR METRIC CARDS
      ═══════════════════════════════════════════════════════ */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          label="Total Headcount"
          value={totalHeadcount}
          sub={
            <span className="flex items-center gap-1 text-blue-600">
              <TrendingUp size={12} />
              HR Department
            </span>
          }
          subColor="text-blue-600"
          sparkValues={[160, 168, 172, 175, 178, 182, totalHeadcount]}
          sparkColor="#2563eb"
        />

        <MetricCard
          label="Present Today"
          value={`${attendancePct}%`}
          sub={
            <span className="flex items-center gap-1 text-emerald-600">
              <UserCheck size={12} />
              {presentToday} of {totalHeadcount} checked in
            </span>
          }
          subColor="text-emerald-600"
          sparkValues={presentSpark.length ? presentSpark : [80, 85, 82, 90, 88, 91, presentToday]}
          sparkColor="#10b981"
        />

        <MetricCard
          label="On Leave Today"
          value={onLeaveToday}
          sub={
            <span className="flex items-center gap-1 text-amber-600">
              <Calendar size={12} />
              {absentToday} absent, {lateToday} late
            </span>
          }
          subColor="text-amber-600"
          sparkValues={[3, 5, 4, 7, 6, 5, onLeaveToday || 1]}
          sparkColor="#f59e0b"
        />

        <MetricCard
          label="Attrition (12 Mo)"
          value="9.2%"
          sub={
            <span className="flex items-center gap-1 text-red-500">
              <TrendingDown size={12} />
              1.1 pts, watch closely
            </span>
          }
          subColor="text-red-500"
          sparkValues={[8, 8.5, 8.8, 9, 9.1, 9.0, 9.2]}
          sparkColor="#ef4444"
        />
      </div>

      {/* ═══════════════════════════════════════════════════════
          ROW 2: TODAY'S ATTENDANCE + HIRING PIPELINE
      ═══════════════════════════════════════════════════════ */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* Left: Today's Attendance breakdown */}
        <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm">
          <div className="flex items-center justify-between mb-5">
            <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wide">Today's Attendance</h3>
            <button
              type="button"
              onClick={() => navigate("/hr/attendance")}
              className="text-xs font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-1 cursor-pointer"
            >
              View All <ChevronRight size={13} />
            </button>
          </div>

          <div className="space-y-4">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-semibold text-blue-600">In Office</span>
                <span className="text-xs font-bold text-slate-700">{presentToday}</span>
              </div>
              <div className="bg-slate-100 rounded-full h-2 overflow-hidden">
                <div
                  className="bg-blue-500 h-2 rounded-full transition-all duration-700"
                  style={{ width: `${totalHeadcount > 0 ? (presentToday / totalHeadcount) * 100 : 0}%` }}
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-semibold text-cyan-600">Remote / Late</span>
                <span className="text-xs font-bold text-slate-700">{lateToday}</span>
              </div>
              <div className="bg-slate-100 rounded-full h-2 overflow-hidden">
                <div
                  className="bg-cyan-400 h-2 rounded-full transition-all duration-700"
                  style={{ width: `${totalHeadcount > 0 ? (lateToday / totalHeadcount) * 100 : 0}%` }}
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-semibold text-amber-600">On Leave</span>
                <span className="text-xs font-bold text-slate-700">{onLeaveToday}</span>
              </div>
              <div className="bg-slate-100 rounded-full h-2 overflow-hidden">
                <div
                  className="bg-amber-400 h-2 rounded-full transition-all duration-700"
                  style={{ width: `${totalHeadcount > 0 ? (onLeaveToday / totalHeadcount) * 100 : 0}%` }}
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-semibold text-red-500">Absent</span>
                <span className="text-xs font-bold text-slate-700">{absentToday}</span>
              </div>
              <div className="bg-slate-100 rounded-full h-2 overflow-hidden">
                <div
                  className="bg-red-400 h-2 rounded-full transition-all duration-700"
                  style={{ width: `${totalHeadcount > 0 ? (absentToday / totalHeadcount) * 100 : 0}%` }}
                />
              </div>
            </div>
          </div>

          {/* Attendance Summary Chips */}
          <div className="mt-5 pt-4 border-t border-slate-100 grid grid-cols-4 gap-2">
            {[
              { label: "Present", val: presentToday, bg: "bg-blue-50", text: "text-blue-700" },
              { label: "Late", val: lateToday, bg: "bg-cyan-50", text: "text-cyan-700" },
              { label: "On Leave", val: onLeaveToday, bg: "bg-amber-50", text: "text-amber-700" },
              { label: "Absent", val: absentToday, bg: "bg-red-50", text: "text-red-600" },
            ].map(({ label, val, bg, text }) => (
              <div key={label} className={`${bg} ${text} rounded-xl p-2.5 text-center`}>
                <p className="text-lg font-extrabold leading-none">{val}</p>
                <p className="text-[10px] font-semibold mt-1 opacity-80">{label}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Hiring Pipeline */}
        <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm">
          <div className="flex items-center justify-between mb-5">
            <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wide">Hiring Pipeline</h3>
            <button
              type="button"
              onClick={() => navigate("/hr/recruitment")}
              className="text-xs font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-1 cursor-pointer"
            >
              View All <ChevronRight size={13} />
            </button>
          </div>

          <div className="space-y-4">
            {[
              { label: "Applied", value: 240, max: 240, color: "bg-blue-500" },
              { label: "Screening", value: 62, max: 240, color: "bg-indigo-500" },
              { label: "Interview", value: 28, max: 240, color: "bg-blue-400" },
              { label: "Offer", value: 9, max: 240, color: "bg-blue-300" },
              { label: "Joined", value: 4, max: 240, color: "bg-emerald-500" },
            ].map(({ label, value, max, color }) => (
              <BarRow key={label} label={label} value={value} max={max} color={color} />
            ))}
          </div>

          {/* Funnel summary */}
          <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between text-xs">
            <span className="text-slate-500 font-medium">Conversion Rate</span>
            <span className="font-bold text-blue-600">1.7% <span className="text-slate-400 font-normal">(Applied → Joined)</span></span>
          </div>

          {/* Quick HR Actions */}
          <div className="mt-4 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => navigate("/hr/invite-employee")}
              className="flex items-center justify-center gap-1.5 py-2.5 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded-xl font-bold text-xs transition cursor-pointer"
            >
              <UserPlus size={13} /> Add Employee
            </button>
            <button
              type="button"
              onClick={() => navigate("/hr/leaves")}
              className="flex items-center justify-center gap-1.5 py-2.5 bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-200 rounded-xl font-bold text-xs transition cursor-pointer"
            >
              <FileText size={13} /> Leave Requests
            </button>
          </div>
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════
          ROW 3: HEADCOUNT BY DEPT + RECENT EMPLOYEES + QUICK ACTIONS
      ═══════════════════════════════════════════════════════ */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

        {/* Headcount by Department */}
        <div className="lg:col-span-5 bg-white rounded-2xl p-6 border border-slate-100 shadow-sm">
          <div className="flex items-center justify-between mb-5">
            <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wide">Headcount by Team</h3>
            <button
              type="button"
              onClick={() => navigate("/hr/employees")}
              className="text-xs font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-1 cursor-pointer"
            >
              View All <ChevronRight size={13} />
            </button>
          </div>

          {deptCounts.length === 0 ? (
            <div className="py-8 text-center text-slate-400 text-xs font-medium">
              No department data available.
            </div>
          ) : (
            <div className="space-y-3.5">
              {deptCounts.slice(0, 6).map(([name, count], i) => (
                <BarRow
                  key={name}
                  label={name}
                  value={count}
                  max={maxDeptCount}
                  color={deptColors[i % deptColors.length]}
                />
              ))}
            </div>
          )}

          {/* Total */}
          <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between">
            <span className="text-xs font-bold text-slate-700">Total Employees</span>
            <span className="text-sm font-extrabold text-blue-600">{totalHeadcount}</span>
          </div>
        </div>

        {/* Recent Employee Activity */}
        <div className="lg:col-span-4 bg-white rounded-2xl p-6 border border-slate-100 shadow-sm flex flex-col">
          <div className="flex items-center justify-between mb-5">
            <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wide">Recent Employees</h3>
            <button
              type="button"
              onClick={() => navigate("/hr/employees")}
              className="text-xs font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-1 cursor-pointer"
            >
              View All <ChevronRight size={13} />
            </button>
          </div>

          <div className="space-y-3 flex-1">
            {recentEmployees.length === 0 ? (
              <div className="py-8 text-center text-slate-400 text-xs font-medium">No employees found.</div>
            ) : (
              recentEmployees.slice(0, 5).map((emp) => {
                const initials = (emp.fullName || "?")
                  .split(" ")
                  .map((n) => n[0])
                  .slice(0, 2)
                  .join("")
                  .toUpperCase();
                const att = todayAtt.find(
                  (a) => (a.employee?._id || a.employee) === emp._id
                );
                const attStatus = att?.status || "Absent";
                const statusStyles = {
                  Present: "bg-emerald-50 text-emerald-700 border-emerald-200",
                  Late: "bg-amber-50 text-amber-700 border-amber-200",
                  Absent: "bg-red-50 text-red-600 border-red-200",
                  Leave: "bg-blue-50 text-blue-700 border-blue-200",
                };

                return (
                  <div
                    key={emp._id}
                    className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-slate-50 transition"
                  >
                    <div className="w-9 h-9 rounded-full bg-blue-600 text-white text-xs font-bold flex items-center justify-center shrink-0">
                      {initials}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-slate-800 truncate">{emp.fullName}</p>
                      <p className="text-[10px] text-slate-400 font-medium truncate">
                        {emp.designation} · {emp.department?.name || "—"}
                      </p>
                    </div>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${statusStyles[attStatus] || statusStyles.Absent}`}>
                      {attStatus}
                    </span>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Quick Actions Panel */}
        <div className="lg:col-span-3 bg-white rounded-2xl p-6 border border-slate-100 shadow-sm flex flex-col gap-3">
          <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wide mb-2">Quick Actions</h3>

          {[
            {
              icon: Users,
              label: "All Employees",
              sub: "View HR roster",
              color: "bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100",
              path: "/hr/employees",
            },
            {
              icon: UserPlus,
              label: "Add Employee",
              sub: "Onboard new hire",
              color: "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100",
              path: "/hr/invite-employee",
            },
            {
              icon: FileText,
              label: "Leave Requests",
              sub: "Review & approve",
              color: "bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100",
              path: "/hr/leaves",
            },
            {
              icon: Calendar,
              label: "Attendance",
              sub: "Daily report",
              color: "bg-indigo-50 text-indigo-700 border-indigo-200 hover:bg-indigo-100",
              path: "/hr/attendance",
            },
            {
              icon: BarChart3,
              label: "HR Reports",
              sub: "Analytics & trends",
              color: "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100",
              path: "/hr/reports",
            },
          ].map(({ icon: Icon, label, sub, color, path }) => (
            <button
              key={label}
              type="button"
              onClick={() => navigate(path)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl border font-medium text-xs transition cursor-pointer text-left ${color}`}
            >
              <Icon size={15} className="shrink-0" />
              <div className="min-w-0">
                <p className="font-bold leading-tight">{label}</p>
                <p className="opacity-70 text-[10px]">{sub}</p>
              </div>
              <ChevronRight size={12} className="ml-auto shrink-0 opacity-50" />
            </button>
          ))}
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════
          ROW 4: ATTENDANCE TREND (10-day Overview)
      ═══════════════════════════════════════════════════════ */}
      {overview.length > 0 && (
        <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wide">Attendance Trend</h3>
              <p className="text-xs text-slate-400 mt-0.5">Last 10 days — Present vs Absent</p>
            </div>
            <div className="flex items-center gap-4 text-xs font-semibold text-slate-600">
              <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-sm bg-blue-500 inline-block" />Present</span>
              <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-sm bg-red-400 inline-block" />Absent</span>
            </div>
          </div>

          <div className="flex items-end justify-around gap-2 h-32">
            {overview.slice(-10).map((day, i) => {
              const maxVal = Math.max(...overview.slice(-10).map(d => (d.present || 0) + (d.absent || 0)), 1);
              const pPct = Math.max(10, ((day.present || 0) / maxVal) * 100);
              const aPct = Math.max(5, ((day.absent || 0) / maxVal) * 100);
              const dateLabel = day.date
                ? new Date(day.date).toLocaleDateString("en-US", { month: "short", day: "numeric" })
                : `D${i + 1}`;

              return (
                <div key={i} className="flex flex-col items-center gap-1 flex-1">
                  <div className="flex items-end gap-1 h-24 w-full justify-center">
                    <div
                      style={{ height: `${pPct}%` }}
                      className="w-3 bg-blue-500 rounded-t-sm flex-1 max-w-[14px] hover:brightness-110 transition cursor-pointer"
                      title={`Present: ${day.present || 0}`}
                    />
                    <div
                      style={{ height: `${aPct}%` }}
                      className="w-3 bg-red-400 rounded-t-sm flex-1 max-w-[14px] hover:brightness-110 transition cursor-pointer"
                      title={`Absent: ${day.absent || 0}`}
                    />
                  </div>
                  <span className="text-[9px] font-semibold text-slate-400 leading-none text-center">{dateLabel}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════
          SELF ATTENDANCE MODAL
      ═══════════════════════════════════════════════════════ */}
      <SelfAttendanceModal
        isOpen={attModalOpen}
        onClose={() => setAttModalOpen(false)}
        mode={attMode}
        onSuccess={(updated) => {
          setMyAttendance(updated);
          toast.success(attMode === "checkIn" ? "Checked in successfully!" : "Checked out successfully!");
          setAttModalOpen(false);
        }}
      />
    </div>
  );
};

export default HRDashboard;
