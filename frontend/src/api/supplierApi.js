import { api } from "./axios";

// GET ALL SUPPLIERS
export const getSuppliers = () => api.get("/suppliers");

// CREATE
export const createSupplier = (data) => api.post("/suppliers", data);

// UPDATE
export const updateSupplier = (id, data) => api.put(`/suppliers/${id}`, data);

// DELETE
export const deleteSupplier = (id) => api.delete(`/suppliers/${id}`);
