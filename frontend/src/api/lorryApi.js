import axios from "axios";

const API = "http://localhost:5001/api/lorries";

export const createLorry = (data) => axios.post(`${API}/create`, data);

export const getLorries = () => axios.get(API);

export const updateLorry = (id, data) => axios.put(`${API}/update/${id}`, data);

export const deleteLorry = (id) => axios.delete(`${API}/delete/${id}`);

// Get Active Lorry Operators
export const getLorryOperators = () => axios.get(`${API}/operators`);

// Get Currently Assigned Operator
export const getLorryAssignedOperator = (lorryId) =>
  axios.get(`${API}/${lorryId}/assigned-operator`);

// Assign / Change Lorry Operator
export const assignLorryOperator = (lorryId, user_id) =>
  axios.put(`${API}/${lorryId}/assign-operator`, { user_id });

// Get Lorry Operator History
export const getLorryOperatorHistory = (lorryId) =>
  axios.get(`${API}/${lorryId}/operator-history`);

export const getMyAssignedLorry = (userId) =>
  axios.get(`${API}/my-lorry/${userId}`);

export const getAvailableLoadingStock = (ownerType) =>
  axios.get(`${API}/loading-stock`, {
    params: { owner_type: ownerType },
  });

export const saveLorryLoading = (data) => axios.post(`${API}/load`, data);

// Get Lorry Stock
export const getLorryStock = (params = {}) =>
  axios.get(`${API}/stock`, { params });

export const getLorryDistributionStock = (userId, ownerType = "") =>
  axios.get(`${API}/distribution-stock`, {
    params: {
      user_id: userId,
      ...(ownerType && { owner_type: ownerType }),
    },
  });

// CREATE LORRY DISTRIBUTION
export const createLorryDistribution = (data) =>
  axios.post(`${API}/distribute`, data);

// Get logged-in Lorry Operator Distributions
export const getMyLorryDistributions = (userId) =>
  axios.get(`${API}/my-distributions`, {
    params: { user_id: userId },
  });

// Get logged-in Lorry Operator Invoices
export const getMyLorryInvoices = (userId) =>
  axios.get(`${API}/my-invoices`, {
    params: { user_id: userId },
  });

// Get Single Lorry Operator Distribution Details
export const getMyLorryDistributionById = (id, userId) =>
  axios.get(`${API}/my-distributions/${id}`, {
    params: { user_id: userId },
  });

export const updateMyLorryDistribution = (id, data) =>
  axios.put(`${API}/my-distributions/${id}`, data);


export const getMyLorryPayments = (userId) =>
  axios.get(`${API}/my-payments`, {
    params: { user_id: userId },
  });

  export const updateMyLorryPayment = (id, data) =>
  axios.put(`${API}/my-payments/${id}`, data);