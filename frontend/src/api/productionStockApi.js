import { api } from "./axios";

// GET ALL FINISHED GOODS STOCK
export const getFinishedGoodsStock = () => api.get("/finished-goods-stock");
