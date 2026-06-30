import { api } from "./axios";

// GET ALL
export const getCustomers = () => api.get("/customers");

// GET BY ID
export const getCustomerById = (id) => api.get(`/customers/${id}`);

// CREATE
export const createCustomer = (data) => api.post("/customers", data);

// UPDATE
export const updateCustomer = (id, data) => api.put(`/customers/${id}`, data);

// DELETE
export const deleteCustomer = (id) => api.delete(`/customers/${id}`);
