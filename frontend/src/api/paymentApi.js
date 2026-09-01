import api from "./axios";

export const getPayments = () => {
  return api.get("/payments");
};

export const createPayment = (data) => {
  return api.post("/payments", data);
};

export const updatePayment = (id, data) => {
  return api.put(`/payments/${id}`, data);
};

// SOFT DELETE PAYMENT

export const deletePayment = (id) => {
  return api.delete(`/payments/${id}`);
};

// Export Monthly Payments Report

export const exportMonthlyPayments = async (month) => {
  const response = await api.get(`/payments/export/monthly?month=${month}`, {
    responseType: "blob",
  });

  return response;
};
