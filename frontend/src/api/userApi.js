import api from "./axios";

// GET ALL USERS
export const getUsers = () => {
  return api.get("/users");
};

// CREATE
export const createUser = (data) => api.post("/users", data);

// UPDATE
export const updateUser = (id, data) => api.put(`/users/${id}`, data);

// DELETE
export const deleteUser = (id) => api.delete(`/users/${id}`);
