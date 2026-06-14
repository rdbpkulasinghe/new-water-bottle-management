import { api } from "./axios";

export const getShifts = () => {
  return api.get("/shifts");
};
