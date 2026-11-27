import { useState, useEffect, useMemo, useCallback } from "react";
import { useAuth } from "../../context/AuthContext";
import {
  Users,
  Zap,
  AlertTriangle,
  Clock,
  Camera,
  CheckCircle2,
  XCircle,
  ChevronRight,
  Activity,
  ArrowRight,
  LogOut,
} from "lucide-react";
import { getTechDashboard } from "../../services/techDashboardService";
import { getMyAttendance } from "../../services/attendenceServices";
import SelfAttendanceModal from "../../components/attendanceCompo/SelfAttendanceModal";
import toast from "react-hot-toast";

// ─── Helper: Status pill colours ────────────────────────────────────────────
const pillColors = {
  "On Track": "bg-green-100 text-green-700",
  "At Risk": "bg-yellow-100 text-yellow-700",
  Delayed: "bg-red-100 text-red-700",
  "On Hold": "bg-gray-100 text-gray-600",
};

// ─── Helper: Initials avatar ────────────────────────────────────────────────
const Avatar = ({ name, color = "bg-blue-600" }) => {
  const initials = (name || "?")
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  return (
    <div
      className={`w-8 h-8 rounded-full ${color} text-white text-xs font-bold flex items-center justify-center shrink-0`}
    >
      {initials}
    </div>
  );
};

// ─── Donut Chart (pure SVG) ─────────────────────────────────────────────────
const DonutChart = ({ segments = [], size = 160 }) => {
  const total = segments.reduce((s, seg) => s + seg.value, 0);
  if (total === 0) {
    return (
      <svg width={size} height={size} viewBox="0 0 36 36">
        <circle
          cx="18" cy="18" r="15.9155"
          fill="none" stroke="#e5e7eb" strokeWidth="3"
        />
        <text x="18" y="20" textAnchor="middle" className="text-[8px] fill-gray-400 font-semibold">
          0%
        </text>
      </svg>
    );
  }

  let cumulative = 0;
  const circumference = 2 * Math.PI * 15.9155;

  return (
    <svg width={size} height={size} viewBox="0 0 36 36">
      {segments.map((seg, i) => {
        const pct = seg.value / total;
        const dash = pct * circumference;
        const gap = circumference - dash;
        const offset = -cumulative * circumference + circumference * 0.25;
        cumulative += pct;
        return (
          <circle
            key={i}
            cx="18" cy="18" r="15.9155"
            fill="none"
            stroke={seg.color}
            strokeWidth="3"
            strokeDasharray={`${dash} ${gap}`}
            strokeDashoffset={offset}
            strokeLinecap="round"
          />
        );
      })}
    </svg>
  );
};

// ─── Sprint Progress Bar ────────────────────────────────────────────────────
const SprintBar = ({ pct = 0 }) => (
  <div className="flex items-center gap-2 w-28">
    <div className="flex-1 h-2.5 bg-gray-100 rounded-full overflow-hidden">
      <div
        className="h-full bg-blue-600 rounded-full transition-all"
        style={{ width: `${Math.min(pct, 100)}%` }}
      />
    </div>
  </div>
);

// ═════════════════════════════════════════════════════════════════════════════
// TECH DASHBOARD COMPONENT
// ═════════════════════════════════════════════════════════════════════════════

const TechDashboard = () => {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [myAttendance, setMyAttendance] = useState(null);
  const [showCheckInModal, setShowCheckInModal] = useState(false);
  const [showCheckOutModal, setShowCheckOutModal] = useState(false);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const [dashRes, attRes] = await Promise.all([
        getTechDashboard(),
        getMyAttendance(),
      ]);
      setData(dashRes.data || null);
      setMyAttendance(attRes?.attendance || null);
    } catch (err) {
      console.error("Tech Dashboard fetch error:", err);
      toast.error("Failed to load Tech Dashboard");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const hasCheckedIn = !!myAttendance?.checkIn;
  const hasCheckedOut = !!myAttendance?.checkOut;

  // Date / greeting
  const now = new Date();
  const formattedDate = now.toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full min-h-[50vh]">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
          <p className="text-gray-500 font-medium">Loading Tech Dashboard...</p>
        </div>
      </div>
    );
  }

  // Destructure with safe defaults
  const {
    engineeringAvailability = {},
    sprintVelocity = {},
    criticalBlockers = {},
    avgWorkingHours = {},
    projects = [],
    overallSprintHealth = 0,
    attendanceLive = {},
    approvals = [],
    escalations = [],
    recentActivity = [],
  } = data || {};

  const donutSegments = [
    { value: attendanceLive.checkedIn || 0, color: "#16a34a", label: "Checked In" },
    { value: attendanceLive.late || 0, color: "#f59e0b", label: "Late" },
    { value: attendanceLive.onLeave || 0, color: "#ef4444", label: "On Leave" },
    { value: attendanceLive.notCheckedIn || 0, color: "#d1d5db", label: "Not Checked In" },
  ];

  return (
    <div className="space-y-6">
      {/* ═══════════════════════════════════════════════════════════
          ATTENDANCE STATUS BANNER
      ═══════════════════════════════════════════════════════════ */}
      <div
        className={`rounded-2xl px-6 py-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 ${
          hasCheckedOut
            ? "bg-gradient-to-r from-blue-600 to-blue-500 text-white"
            : hasCheckedIn
            ? "bg-green-600 text-white"
            : "bg-gradient-to-r from-[#1e293b] to-[#334155] text-white"
        }`}
      >
        <div className="flex items-start gap-3">
          <div className="mt-0.5">
            {hasCheckedOut ? (
              <CheckCircle2 size={24} />
            ) : hasCheckedIn ? (
              <CheckCircle2 size={24} />
            ) : (
              <AlertTriangle size={24} className="text-yellow-400" />
            )}
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider opacity-80">
              Attendance Status
            </p>
            <h2 className="text-lg font-bold mt-0.5">
              {hasCheckedOut
                ? `Day Complete — Checked Out at ${myAttendance.checkOut}`
                : hasCheckedIn
                ? `You Checked In at ${myAttendance.checkIn}`
                : "You Have Not Checked In Today"}
            </h2>
            <p className="text-sm opacity-80 mt-0.5">
              {hasCheckedOut
                ? `Worked ${myAttendance.workingHours ? `${Math.floor(myAttendance.workingHours)}h ${Math.round((myAttendance.workingHours % 1) * 60)}m` : "—"}. See you tomorrow!`
                : hasCheckedIn
                ? "Have a productive day!"
                : "Please capture your laptop webcam photo and geo-tag to start working hours."}
            </p>
          </div>
        </div>

        {/* Check-In button */}
        {!hasCheckedIn && (
          <button
            onClick={() => setShowCheckInModal(true)}
            className="bg-green-500 hover:bg-green-600 text-white font-semibold px-5 py-2.5 rounded-xl flex items-center gap-2 transition shrink-0"
          >
            <Camera size={18} />
            Self Check In Now
          </button>
        )}

        {/* Check-Out button */}
        {hasCheckedIn && !hasCheckedOut && (
          <button
            onClick={() => setShowCheckOutModal(true)}
            className="bg-white/20 hover:bg-white/30 backdrop-blur text-white font-semibold px-5 py-2.5 rounded-xl flex items-center gap-2 border border-white/30 transition shrink-0"
          >
            <LogOut size={18} />
            Self Check Out
          </button>
        )}
      </div>

      {/* ═══════════════════════════════════════════════════════════
          4 KPI STAT CARDS
      ═══════════════════════════════════════════════════════════ */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Engineering Availability */}
        <div className="bg-white rounded-2xl border p-5 space-y-2">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
              Engineering Availability
            </p>
            <Users size={18} className="text-blue-500" />
          </div>
          <h3 className="text-3xl font-bold text-slate-900">
            {engineeringAvailability.percentage || 0}%
            <span className="text-base font-normal text-gray-500 ml-1">
              ({engineeringAvailability.available || 0}/{engineeringAvailability.total || 0})
            </span>
          </h3>
          <p className="text-xs text-gray-500">
            {engineeringAvailability.onLeave || 0} On Leave
            {engineeringAvailability.remote > 0
              ? ` + ${engineeringAvailability.remote} Remote`
              : ""}
          </p>
        </div>

        {/* Active Sprint Velocity */}
        <div className="bg-white rounded-2xl border p-5 space-y-2">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
              Active Sprint Velocity
            </p>
            <Zap size={18} className="text-green-500" />
          </div>
          <h3 className="text-3xl font-bold text-slate-900">
            {sprintVelocity.percentage || 0}%
          </h3>
          <p className="text-xs text-gray-500">
            {sprintVelocity.completed || 0} / {sprintVelocity.total || 0} Story Points Completed
          </p>
        </div>

        {/* Critical Blockers / Bugs */}
        <div className="bg-white rounded-2xl border p-5 space-y-2">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
              Critical Blockers / Bugs
            </p>
            {criticalBlockers.open > 0 ? (
              <span className="bg-red-100 text-red-700 text-[10px] font-bold px-2 py-0.5 rounded-full">
                Critical
              </span>
            ) : (
              <CheckCircle2 size={18} className="text-green-500" />
            )}
          </div>
          <h3 className="text-3xl font-bold text-slate-900">
            {criticalBlockers.open || 0}{" "}
            <span className="text-base font-normal text-gray-500">Open</span>
          </h3>
          <p className="text-xs text-gray-500">
            {criticalBlockers.topBlocker
              ? criticalBlockers.topBlocker
              : criticalBlockers.highPriority > 0
              ? `${criticalBlockers.highPriority} High-Priority`
              : "No critical issues"}
          </p>
        </div>

        {/* Avg. Engineering Working Hours */}
        <div className="bg-white rounded-2xl border p-5 space-y-2">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
              Avg. Engineering Working Hours
            </p>
            <Clock size={18} className="text-purple-500" />
          </div>
          <h3 className="text-3xl font-bold text-slate-900">
            {avgWorkingHours.display || "0h 0m"}
          </h3>
          <p className="text-xs text-gray-500">
            Across {avgWorkingHours.squads || 0} Squad{(avgWorkingHours.squads || 0) !== 1 ? "s" : ""}
          </p>
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════════
          PROJECTS TABLE + TEAM ATTENDANCE DONUT
      ═══════════════════════════════════════════════════════════ */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Projects & Sprint Health (2/3 width) */}
        <div className="lg:col-span-2 bg-white rounded-2xl border p-6">
          <div className="flex items-center justify-between mb-1">
            <div>
              <h3 className="text-lg font-bold text-slate-900">
                Active Projects & Sprint Health
              </h3>
              <p className="text-sm text-gray-500">Active Engineering Projects</p>
            </div>
            <span className="text-2xl font-bold text-blue-600">
              {overallSprintHealth}%
            </span>
          </div>

          {projects.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-gray-400">
              <Activity size={40} className="mb-3 opacity-40" />
              <p className="font-medium">No active projects</p>
              <p className="text-sm">Projects will appear here once created.</p>
            </div>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs text-gray-500 uppercase tracking-wide border-b">
                    <th className="pb-3 pr-4">Project Name</th>
                    <th className="pb-3 pr-4">Tech Lead</th>
                    <th className="pb-3 pr-4">Sprint Progress</th>
                    <th className="pb-3 pr-4">Status Pill</th>
                    <th className="pb-3">Target Date</th>
                  </tr>
                </thead>
                <tbody>
                  {projects.map((p) => (
                    <tr key={p._id} className="border-b last:border-b-0 hover:bg-gray-50">
                      <td className="py-3 pr-4 font-medium text-slate-800">
                        {p.name}
                      </td>
                      <td className="py-3 pr-4 text-gray-600">{p.techLead}</td>
                      <td className="py-3 pr-4">
                        <SprintBar pct={p.progressPct} />
                      </td>
                      <td className="py-3 pr-4">
                        <span
                          className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
                            pillColors[p.statusPill] || "bg-gray-100 text-gray-600"
                          }`}
                        >
                          {p.statusPill}
                        </span>
                      </td>
                      <td className="py-3 text-gray-600">
                        {p.targetDate
                          ? new Date(p.targetDate).toLocaleDateString("en-US", {
                              month: "numeric",
                              day: "numeric",
                              year: "numeric",
                            })
                          : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Team Attendance Live — Donut (1/3 width) */}
        <div className="bg-white rounded-2xl border p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-lg font-bold text-slate-900">
                Engineering Team Pulse
              </h3>
              <p className="text-sm text-gray-500">Team Attendance Live</p>
            </div>
            <span className="text-2xl font-bold text-blue-600">
              {attendanceLive.totalTeam > 0
                ? Math.round(
                    ((attendanceLive.checkedIn || 0) /
                      attendanceLive.totalTeam) *
                      100
                  )
                : 0}
              %
            </span>
          </div>

          <div className="flex items-center justify-center">
            <DonutChart segments={donutSegments} size={150} />
          </div>

          {/* Legend */}
          <div className="mt-4 space-y-2 text-sm">
            {donutSegments.map((seg) => (
              <div key={seg.label} className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span
                    className="w-3 h-3 rounded-full inline-block"
                    style={{ backgroundColor: seg.color }}
                  />
                  <span className="text-gray-600">{seg.label}</span>
                </div>
                <span className="font-semibold text-slate-800">{seg.value}</span>
              </div>
            ))}
          </div>

          {/* Recent check-in list */}
          {(attendanceLive.recentCheckins || []).length > 0 && (
            <div className="mt-4 pt-4 border-t space-y-2">
              {attendanceLive.recentCheckins.map((r, i) => (
                <div key={i} className="flex items-center gap-2">
                  <Avatar
                    name={r.name}
                    color={
                      r.label === "Late"
                        ? "bg-yellow-500"
                        : r.label === "On Leave"
                        ? "bg-red-500"
                        : "bg-green-600"
                    }
                  />
                  <div className="text-sm">
                    <span className="font-medium text-slate-800">{r.name}</span>
                    <span className="text-gray-500 ml-1">({r.label})</span>
                  </div>
                </div>
              ))}
            </div>
          )}

          <button className="mt-4 text-sm text-blue-600 font-medium flex items-center gap-1 hover:underline">
            View All Attendance <ArrowRight size={14} />
          </button>
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════════
          BOTTOM ROW: APPROVALS + ACTIVITY FEED
      ═══════════════════════════════════════════════════════════ */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Executive Approvals & Escalations */}
        <div className="bg-white rounded-2xl border p-6">
          <h3 className="text-lg font-bold text-slate-900 mb-4">
            Executive Approvals & Escalations
          </h3>

          {approvals.length === 0 && escalations.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 text-gray-400">
              <CheckCircle2 size={36} className="mb-3 opacity-40" />
              <p className="font-medium">All clear!</p>
              <p className="text-sm">No pending approvals or escalations.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {approvals.map((a, i) => (
                <div
                  key={a._id || i}
                  className="flex items-center justify-between p-3 bg-gray-50 rounded-xl"
                >
                  <div className="text-sm">
                    <span className="text-gray-500">({i + 1})</span>{" "}
                    <span className="font-medium text-slate-800">
                      {a.type}: {a.description}
                    </span>
                  </div>
                  <div className="flex gap-2 shrink-0">
                    <button className="bg-green-500 hover:bg-green-600 text-white text-xs font-semibold px-3 py-1.5 rounded-lg transition">
                      Approve
                    </button>
                    <button className="bg-red-500 hover:bg-red-600 text-white text-xs font-semibold px-3 py-1.5 rounded-lg transition">
                      Reject
                    </button>
                  </div>
                </div>
              ))}

              {escalations.map((e, i) => (
                <div
                  key={e._id || i}
                  className="flex items-center justify-between p-3 bg-red-50 rounded-xl"
                >
                  <div className="text-sm">
                    <span className="text-gray-500">({approvals.length + i + 1})</span>{" "}
                    <span className="font-medium text-slate-800">
                      Escalation: {e.description}
                    </span>
                  </div>
                  <div className="flex gap-2 shrink-0">
                    <button className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold px-3 py-1.5 rounded-lg transition">
                      Assign to SWAT Team
                    </button>
                    <button className="border border-gray-300 text-gray-700 text-xs font-semibold px-3 py-1.5 rounded-lg hover:bg-gray-100 transition">
                      View Details
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Engineering Activity Feed */}
        <div className="bg-white rounded-2xl border p-6">
          <h3 className="text-lg font-bold text-slate-900 mb-4">
            Recent Engineering Activity Feed
          </h3>

          {recentActivity.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 text-gray-400">
              <Activity size={36} className="mb-3 opacity-40" />
              <p className="font-medium">No recent activity</p>
              <p className="text-sm">Activity will appear here as work progresses.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {recentActivity.map((act, i) => (
                <div
                  key={i}
                  className="flex items-start gap-3 p-3 bg-gray-50 rounded-xl"
                >
                  <span className="bg-blue-100 text-blue-700 text-xs font-bold w-6 h-6 flex items-center justify-center rounded-full shrink-0 mt-0.5">
                    {i + 1}
                  </span>
                  <div className="text-sm">
                    <p className="text-slate-800">
                      <span className="font-semibold">{act.description}</span>
                      {act.detail && (
                        <span className="text-gray-500"> — {act.detail}</span>
                      )}
                    </p>
                    <p className="text-xs text-gray-400 mt-0.5">
                      {act.time
                        ? new Date(act.time).toLocaleString("en-US", {
                            month: "short",
                            day: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          })
                        : ""}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════════
          SELF ATTENDANCE MODALS (Check-In & Check-Out)
      ═══════════════════════════════════════════════════════════ */}
      {showCheckInModal && (
        <SelfAttendanceModal
          isOpen={showCheckInModal}
          onClose={() => setShowCheckInModal(false)}
          mode="checkIn"
          onSuccess={() => {
            setShowCheckInModal(false);
            fetchData();
            toast.success("Checked in successfully!");
          }}
        />
      )}

      {showCheckOutModal && (
        <SelfAttendanceModal
          isOpen={showCheckOutModal}
          onClose={() => setShowCheckOutModal(false)}
          mode="checkOut"
          onSuccess={() => {
            setShowCheckOutModal(false);
            fetchData();
            toast.success("Checked out successfully!");
          }}
        />
      )}
    </div>
  );
};

export default TechDashboard;
