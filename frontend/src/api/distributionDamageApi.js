import api from "./axios";

// GET ALL DISTRIBUTION DAMAGE
export const getDistributionDamage = () =>
  api.get("/distribution-damage");

// CREATE DISTRIBUTION DAMAGE
export const createDistributionDamage = (data) =>
  api.post("/distribution-damage", data);

// UPDATE DISTRIBUTION DAMAGE
export const updateDistributionDamage = (id, data) =>
  api.put(`/distribution-damage/${id}`, data);

// DELETE DISTRIBUTION DAMAGE
export const deleteDistributionDamage = (id) =>
  api.delete(`/distribution-damage/${id}`);