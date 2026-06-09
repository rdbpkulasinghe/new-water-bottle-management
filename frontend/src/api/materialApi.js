import axios from "axios";

const API = "http://localhost:5000/api/materials";

// GET ALL
export const fetchMaterials = () => axios.get(API);

// ADD
export const createMaterial = (data) => axios.post(API, data);

// UPDATE
export const updateMaterial = (id, data) => axios.put(`${API}/${id}`, data);

// DELETE
export const deleteMaterial = (id) => axios.delete(`${API}/${id}`);
