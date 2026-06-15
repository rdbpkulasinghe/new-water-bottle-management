import { api } from "./axios";

export const getRawMaterialStock = () => {
  return api.get("/raw-material-stock");
};
