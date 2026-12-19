
import api from "./axios";

// GET DISTRIBUTION SETTINGS
export const getDistributionSettings = () => {
  return api.get("/distribution-settings");
};

// UPDATE DISTRIBUTION SETTINGS
export const updateDistributionSettings = (mode) => {
  return api.put("/distribution-settings", {
    batch_selection_mode: mode,
  });
};
