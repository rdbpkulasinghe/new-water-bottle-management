import axios from "axios";

const API_URL = "http://localhost:5000/api/distribution-settings";

export const getDistributionSettings = () => {
  return axios.get(API_URL);
};

export const updateDistributionSettings = (mode) => {
  return axios.put(API_URL, {
    batch_selection_mode: mode,
  });
};
