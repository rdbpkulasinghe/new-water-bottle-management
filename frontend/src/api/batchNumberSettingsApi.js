
import api from "./axios";

// GET current batch number settings
export const getBatchNumberSettings = () =>
  api.get("/batch-number-settings");

// SAVE batch number settings
export const updateBatchNumberSettings = (batch_mode) =>
  api.put("/batch-number-settings", { batch_mode });

