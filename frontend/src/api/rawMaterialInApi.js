import { api } from "./axios";

export const getRawMaterialIns = () => {
  return api.get("/raw-material-in");
};

export const createRawMaterialIn = (data) => {
  return api.post("/raw-material-in", data);
};

export const deleteRawMaterialIn = (id) => {
  return api.delete(`/raw-material-in/${id}`);
};
