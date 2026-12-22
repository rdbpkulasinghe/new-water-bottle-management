//import { data } from "react-router-dom";
import api from "./axios";

// GET ALL PRODUCTS
export const getProducts = () => api.get("/products");

// CREATE PRODUCT
export const createProduct = (data) => api.post("/products", data);

// DELETE PRODUCT
export const deleteProduct = (id) => api.delete(`/products/${id}`);

// GET ONE PRODUCT
export const getProductById = (id) => api.get(`/products/${id}`);

//update

export const updateProduct = (id, data) => api.put(`/products/${id}`, data);
