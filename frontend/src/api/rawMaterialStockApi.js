import api from "./axios";

export const getRawMaterialStock = () => {
  return api.get("/raw-material-stock");
};

export const getProductionMaterials = () =>
  api.get("/raw-material-stock/production-materials");

export const getProductionDamageMaterials = (prodInId) =>
  api.get(`/raw-material-stock/production-damage-materials?prod_in_id=${prodInId}`);