import { api } from "./axios";

export const getProductionIn = () => {
  return api.get("/production-in");
};

export const createProductionIn = (data) => {
  return api.post("/production-in", data);
};

export const deleteProductionIn = (id) => {
  return api.delete(`/production-in/${id}`);
};
