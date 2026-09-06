import axios from "axios";

const API_URL = "http://localhost:5000/api/filling";

export const getFillings = async () => {
  const response = await axios.get(API_URL);
  return response.data;
};

export const getFillingById = async (id) => {
  const response = await axios.get(`${API_URL}/${id}`);
  return response.data;
};

export const createFilling = async (data) => {
  const response = await axios.post(API_URL, data);
  return response.data;
};

export const updateFilling = async (id, data) => {
  const response = await axios.put(`${API_URL}/${id}`, data);
  return response.data;
};

export const updateFillingStatus = async (id, status) => {
  const response = await axios.patch(`${API_URL}/${id}/status`, {
    status,
  });

  return response.data;
};

export const deleteFilling = async (id) => {
  const response = await axios.delete(`${API_URL}/${id}`);
  return response.data;
};
