import api from "./axios";

// GET ALL DAMAGE
export const getDamage = () => api.get("/damage/all");

// CREATE DAMAGE
export const createDamage = (data) => api.post("/damage", data);

// UPDATE DAMAGE
export const updateDamage = (id, data) => api.put(`/damage/${id}`, data);

// DELETE DAMAGE
export const deleteDamage = (id) => api.delete(`/damage/${id}`);

// GET DAMAGE BY PRODUCTION IN ID
export const getDamageByProductionIn = (prodInId) =>
  api.get(`/damage/production-in/${prodInId}`);

// UPDATE DAMAGE REPLACEMENT STATUS
export const updateDamageReplacementStatus = (id, status) =>
  api.put(`/damage/${id}/replacement-status`, {
    replacement_status: status,
  });

export const createDistributionDamage = (data) =>
  api.post("/damage/distribution", data);

// LORRY OPERATOR COLLECTION REMINDERS
