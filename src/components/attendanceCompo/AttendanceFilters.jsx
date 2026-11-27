import { useEffect, useState } from "react";
import { getDepartments } from "../../services/invitationServices";

const AttendanceFilters = ({
  search,
  setSearch,
  department,
  setDepartment,
  setCurrentPage,
  lockDepartment = false,
}) => {
  const [departments, setDepartments] = useState([]);

  useEffect(() => {
    // No need to load all departments if the filter is locked
    if (lockDepartment) return;
    const fetchDept = async () => {
      try {
        const data = await getDepartments();
        setDepartments(data.departments || []);
      } catch (err) {
        console.error("Failed to load departments in AttendanceFilters:", err);
      }
    };
    fetchDept();
  }, [lockDepartment]);

  return (
    <div className="bg-white rounded-2xl shadow-sm border p-6 mb-6">
      <div className={`grid grid-cols-1 gap-4 ${lockDepartment ? "md:grid-cols-2" : "md:grid-cols-3"}`}>
        <input
          type="text"
          placeholder="🔍 Search employee by name, email or ID..."
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setCurrentPage(1);
          }}
          className="border rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500"
        />

        {/* Only show department selector for users who are NOT locked to one dept */}
        {!lockDepartment && (
          <select
            value={department}
            onChange={(e) => {
              setDepartment(e.target.value);
              setCurrentPage(1);
            }}
            className="border rounded-xl px-4 py-3"
          >
            <option value="">All Departments</option>
            {departments.map((dept) => (
              <option key={dept._id} value={dept._id}>
                {dept.name} ({dept.code})
              </option>
            ))}
          </select>
        )}

        <button
          onClick={() => {
            setSearch("");
            if (!lockDepartment) setDepartment("");
            setCurrentPage(1);
          }}
          className="bg-blue-600 hover:bg-blue-700 text-white rounded-xl py-3 font-semibold transition"
        >
          Reset Filters
        </button>
      </div>
    </div>
  );
};

export default AttendanceFilters;
