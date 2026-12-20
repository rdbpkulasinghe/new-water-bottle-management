
import api from "./axios";

const API = "/lorries";

export const createLorry = (data) => api.post(`${API}/create`, data);

export const getLorries = () => api.get(API);

export const updateLorry = (id, data) =>
  api.put(`${API}/update/${id}`, data);

export const deleteLorry = (id) =>
  api.delete(`${API}/delete/${id}`);

// Get Active Lorry Operators
export const getLorryOperators = () => api.get(`${API}/operators`);

// Get Currently Assigned Operator
export const getLorryAssignedOperator = (lorryId) =>
  api.get(`${API}/${lorryId}/assigned-operator`);

// Assign / Change Lorry Operator
export const assignLorryOperator = (lorryId, user_id) =>
  api.put(`${API}/${lorryId}/assign-operator`, { user_id });

// Get Lorry Operator History
export const getLorryOperatorHistory = (lorryId) =>
  api.get(`${API}/${lorryId}/operator-history`);

export const getMyAssignedLorry = (userId) =>
  api.get(`${API}/my-lorry/${userId}`);

export const getAvailableLoadingStock = (ownerType) =>
  api.get(`${API}/loading-stock`, {
    params: { owner_type: ownerType },
  });

export const saveLorryLoading = (data) =>
  api.post(`${API}/load`, data);

// Get Lorry Stock
export const getLorryStock = (params = {}) =>
  api.get(`${API}/stock`, { params });

export const getLorryDistributionStock = (userId, ownerType = "") =>
  api.get(`${API}/distribution-stock`, {
    params: {
      user_id: userId,
      ...(ownerType && { owner_type: ownerType }),
    },
  });

// CREATE LORRY DISTRIBUTION
export const createLorryDistribution = (data) =>
  api.post(`${API}/distribute`, data);

// Get logged-in Lorry Operator Distributions
export const getMyLorryDistributions = (userId) =>
  api.get(`${API}/my-distributions`, {
    params: { user_id: userId },
  });

// Get logged-in Lorry Operator Invoices
export const getMyLorryInvoices = (userId) =>
  api.get(`${API}/my-invoices`, {
    params: { user_id: userId },
  });

// Get Single Lorry Operator Distribution Details
export const getMyLorryDistributionById = (id, userId) =>
  api.get(`${API}/my-distributions/${id}`, {
    params: { user_id: userId },
  });

export const updateMyLorryDistribution = (id, data) =>
  api.put(`${API}/my-distributions/${id}`, data);

export const getMyLorryPayments = (userId) =>
  api.get(`${API}/my-payments`, {
    params: { user_id: userId },
  });

export const updateMyLorryPayment = (id, data) =>
  api.put(`${API}/my-payments/${id}`, data);


export const deleteMyLorryDistribution = (id, userId) =>
  api.delete(`${API}/my-distributions/${id}`, {
    params: { user_id: userId },
  });


  // Create Lorry Shop Return
export const createLorryShopReturn = (data) =>
  api.post(`${API}/shop-return`, data);


export const getMyLorryPendingPayments = (userId) =>
  api.get(`${API}/my-pending-payments`, {
    params: { user_id: userId },
  });