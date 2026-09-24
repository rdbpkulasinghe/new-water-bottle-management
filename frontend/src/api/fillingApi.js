<<<<<<< HEAD
import api from "./axios";
=======
import axios from "axios";

const API_URL = "http://localhost:5001/api/filling";
>>>>>>> 74176b9aeb50fd2c86e083d18e4fb938e84d2924

// GET ALL
export const getFillings = async () => {
  const response = await api.get("/filling");
  return response.data;
};

// GET BY ID
export const getFillingById = async (id) => {
  const response = await api.get(`/filling/${id}`);
  return response.data;
};

// CREATE
export const createFilling = async (data) => {
  const response = await api.post("/filling", data);
  return response.data;
};

// UPDATE
export const updateFilling = async (id, data) => {
  const response = await api.put(`/filling/${id}`, data);
  return response.data;
};

// UPDATE STATUS
export const updateFillingStatus = async (id, status) => {
  const response = await api.patch(`/filling/${id}/status`, {
    status,
  });
  return response.data;
};

// DELETE
export const deleteFilling = async (id) => {
  const response = await api.delete(`/filling/${id}`);
  return response.data;
};
