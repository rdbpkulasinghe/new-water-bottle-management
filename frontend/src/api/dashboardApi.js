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

// FINANCIAL SUMMARY
export const getFinancialSummary = () => {
  return api.get("/dashboard/financial-summary");
};

// FACTORY & LORRY SALES
export const getSalesBySource = () => {
  return api.get("/dashboard/sales-by-source");
};

// COLLECTION REMINDERS
export const getCollectionReminders = () => {
  return api.get("/dashboard/collection-reminders");
};

// LOW STOCK ALERTS
export const getLowStockAlerts = () => {
  return api.get("/dashboard/low-stock-alerts");
};

// CREDIT TO COLLECT
export const getCreditToCollect = () => {
  return api.get("/dashboard/credit-to-collect");
};

export const getOverduePayments = () => {
  return api.get("/dashboard/overdue-payments");
};

export const getChequesToCollect = () => {
  return api.get("/dashboard/cheques-to-collect");
};

export const getLorryCreditToCollect = (lorry_id) =>
  api.get("/dashboard/lorry/credit-to-collect", {
    params: { lorry_id },
  });

export const getLorryChequesToCollect = (lorry_id) =>
  api.get("/dashboard/lorry/cheques-to-collect", {
    params: { lorry_id },
  });

export const getLorryOverduePayments = (lorry_id) =>
  api.get("/dashboard/lorry/overdue-payments", {
    params: { lorry_id },
  });
