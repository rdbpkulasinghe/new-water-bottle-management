import { api } from "./axios";

export const getProductionIn = () => api.get("/production-in");

export const createProductionIn = (data) => api.post("/production-in", data);

export const deleteProductionIn = (id) => api.delete(`/production-in/${id}`);

export const updateProductionStatus = (id, status) =>
  api.put(`/production-status/status/${id}`, { status });