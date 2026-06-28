import { api } from "./axios";

// GET ALL
export const getProductionOut = () => api.get("/production-out");

// CREATE
export const createProductionOut = (data) => api.post("/production-out", data);

// UPDATE
export const updateProductionOut = (id, data) =>
  api.put(`/production-out/${id}`, data);

// DELETE
export const deleteProductionOut = (id) => api.delete(`/production-out/${id}`);
