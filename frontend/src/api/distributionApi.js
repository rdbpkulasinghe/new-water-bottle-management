import { api } from "./axios";

export const getDistributions = () => api.get("/distribution");
export const createDistribution = (data) => api.post("/distribution", data);
export const deleteDistribution = (id) => api.delete(`/distribution/${id}`);
