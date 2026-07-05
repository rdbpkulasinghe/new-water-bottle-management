import { api } from "./axios";

// GET ALL MATERIALS
export const getMaterials = () => {
  return api.get("/materials");
};

// CREATE MATERIAL
export const createMaterial = (data) => {
  return api.post("/materials", data);
};

// UPDATE MATERIAL
export const updateMaterial = (id, data) => {
  return api.put(`/materials/${id}`, data);
};

// DELETE MATERIAL
export const deleteMaterial = (id) => {
  return api.delete(`/materials/${id}`);
};

// GET TYPES
export const getMaterialTypes = () => {
  return api.get("/material-types");
};

// GET SIZES BY TYPE
export const getSizesByType = (typeId) => {
  return api.get(`/material-sizes/${typeId}`);
};

export const getMaterialNames = (typeId, sizeId) => {
  return api.get(`/material-names?type_id=${typeId}&size_id=${sizeId}`);
};