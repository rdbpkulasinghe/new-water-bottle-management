import api from "./axios";

// GET ALL DAMAGE
export const getDamage = () => api.get("/damage");

// CREATE DAMAGE
export const createDamage = (data) =>
  api.post("/damage", data);

// UPDATE DAMAGE
export const updateDamage = (id, data) =>
  api.put(`/damage/${id}`, data);

// DELETE DAMAGE
export const deleteDamage = (id) =>
  api.delete(`/damage/${id}`);