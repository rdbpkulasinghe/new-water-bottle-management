import api from "./axios";

// TODAY PRODUCTION
export const getTodayProduction = () => {
  return api.get("/dashboard/today-production");
};

// RAW MATERIAL STOCK SUMMARY
export const getRawMaterialStockSummary = () => {
  return api.get("/dashboard/raw-material-stock");
};

// FINISHED GOODS STOCK SUMMARY
export const getFinishedGoodsStockSummary = () => {
  return api.get("/dashboard/finished-stock");
};

// TODAY DISTRIBUTION SUMMARY
export const getTodayDistribution = () => {
  return api.get("/dashboard/today-distribution");
};
//today p out
export const getTodayProductionOut = () => {
  return api.get("/dashboard/today-production-out");
};

//today p out
export const getProductionOverview = () => {
  return api.get("/dashboard/productionOverview");
};
//recent-distributions

export const getRecentDistributions = () => {
  return api.get("/dashboard/recent-distributions");
};
