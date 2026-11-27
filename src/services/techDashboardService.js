import api from "../api/axios";

/**
 * Fetch CTO / Technology dashboard data.
 */
export const getTechDashboard = async () => {
  const res = await api.get("/tech/dashboard");
  return res.data;
};
