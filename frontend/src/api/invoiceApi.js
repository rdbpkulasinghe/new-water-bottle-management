import { api } from "./axios";

export const getInvoiceByDistribution = (id) =>
  api.get(`/invoices/by-distribution/${id}`);
