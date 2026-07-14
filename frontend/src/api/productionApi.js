import api from "./axios";

// GET ALL
export const getProductionIn = () => api.get("/production-in");

// GET BY ID
export const getProductionInById = (id) => api.get(`/production-in/${id}`);

// CREATE
export const createProductionIn = (data) => api.post("/production-in", data);

// DELETE
export const deleteProductionIn = (id) => api.delete(`/production-in/${id}`);

// STATUS
export const updateProductionStatus = (id, status) =>
  api.put(`/production-in/status/${id}`, { status });

//report

export const exportProductionReport = async (month) => {
  const response = await api.get(`/production-in/export?month=${month}`, {
    responseType: "blob",
  });

  const blob = new Blob([response.data], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });

  const url = window.URL.createObjectURL(blob);

  const link = document.createElement("a");
  link.href = url;
  link.download = `Production_Report_${month}.xlsx`;

  document.body.appendChild(link);
  link.click();

  link.remove();

  window.URL.revokeObjectURL(url);
};
