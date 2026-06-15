import { api } from "./axios";

export const getProductionIn = () => api.get("/production-in");

export const createProductionIn = (data) => api.post("/production-in", data);

export const deleteProductionIn = (id) => api.delete(`/production-in/${id}`);

// STATUS
export const startProduction = (id) =>
  api.put(`/production-status/${id}/start`);

export const completeProduction = (id) =>
  api.put(`/production-status/${id}/complete`);

export const cancelProduction = (id) =>
  api.put(`/production-status/${id}/cancel`);
