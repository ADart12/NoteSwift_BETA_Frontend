import api from "../api/axios";

// ── Projects ─────────────────────────────────────────────────────────────────
export const getProjects = async (params = {}) => {
  const res = await api.get("/engineering/projects", { params });
  return res.data;
};

export const createProject = async (payload) => {
  const res = await api.post("/engineering/projects", payload);
  return res.data;
};

export const updateProject = async (id, payload) => {
  const res = await api.patch(`/engineering/projects/${id}`, payload);
  return res.data;
};

export const deleteProject = async (id) => {
  const res = await api.delete(`/engineering/projects/${id}`);
  return res.data;
};

// ── Tasks ─────────────────────────────────────────────────────────────────────
export const getTasks = async (params = {}) => {
  const res = await api.get("/engineering/tasks", { params });
  return res.data;
};

export const createTask = async (payload) => {
  const res = await api.post("/engineering/tasks", payload);
  return res.data;
};

export const updateTask = async (id, payload) => {
  const res = await api.patch(`/engineering/tasks/${id}`, payload);
  return res.data;
};

export const deleteTask = async (id) => {
  const res = await api.delete(`/engineering/tasks/${id}`);
  return res.data;
};

// ── Members ───────────────────────────────────────────────────────────────────
export const getEngineeringMembers = async () => {
  const res = await api.get("/engineering/members");
  return res.data;
};
