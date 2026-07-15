import api from "./axios";

// GET ALL
export const getProductionOut = () => api.get("/production-out");

// CREATE
export const createProductionOut = (data) => api.post("/production-out", data);

// UPDATE
export const updateProductionOut = (id, data) =>
  api.put(`/production-out/${id}`, data);

// DELETE
export const deleteProductionOut = (id) => api.delete(`/production-out/${id}`);

//export

export const exportProductionOutReport = async (month) => {
  const response = await api.get(`/production-out/export?month=${month}`, {
    responseType: "blob",
  });

  const blob = new Blob([response.data]);

  const url = window.URL.createObjectURL(blob);

  const link = document.createElement("a");

  link.href = url;
  link.download = `Production_Out_Report_${month}.xlsx`;

  document.body.appendChild(link);
  link.click();

  link.remove();

  window.URL.revokeObjectURL(url);
};
