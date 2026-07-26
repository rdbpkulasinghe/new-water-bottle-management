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
