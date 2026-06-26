import { api } from "./axios";

// GET ALL
export const getProductionIn = () => api.get("/production-in");

// GET BY ID
export const getProductionInById = (id) => api.get(`/production-in/${id}`);

// CREATE
export const createProductionIn = (data) =>
  api.post("/production-in", data);

// DELETE
export const deleteProductionIn = (id) =>
  api.delete(`/production-in/${id}`);

// STATUS
export const updateProductionStatus = (id, status) =>
  api.put(`/production-in/status/${id}`, { status });