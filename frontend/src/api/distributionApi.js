import api from "./axios";

export const getDistributions = () => api.get("/distribution");
export const createDistribution = (data) => api.post("/distribution", data);
export const deleteDistribution = (id) => api.delete(`/distribution/${id}`);
export const getFinishedGoodsStock = () => {
  return api.get("/distribution/finished-goods-stock");
};
// UPDATE DISTRIBUTION
export const updateDistribution = async (id, data) => {
  const response = await api.put(`/distribution/${id}`, data);

  return response.data;
};

export const exportDistributionReport = async (month) => {
  const response = await api.get(`/distribution/export?month=${month}`, {
    responseType: "blob",
  });

  const blob = new Blob([response.data]);

  const url = window.URL.createObjectURL(blob);

  const link = document.createElement("a");

  link.href = url;

  link.download = `Distribution_${month}.xlsx`;

  document.body.appendChild(link);

  link.click();

  link.remove();

  window.URL.revokeObjectURL(url);
};

// GET BATCH-WISE STOCK
export const getBatchWiseStock = () => {
  return api.get("/finished-goods-stock/batch-wise");
};