import api from "./axios";

export const getRawMaterialIns = () => {
  return api.get("/raw-material-in");
};

export const createRawMaterialIn = (data) => {
  return api.post("/raw-material-in", data);
};

export const deleteRawMaterialIn = (id) => {
  return api.delete(`/raw-material-in/${id}`);
};

export const exportRawMaterialInReport = async (month) => {
  const response = await api.get(`/raw-material-in/export?month=${month}`, {
    responseType: "blob",
  });

  const blob = new Blob([response.data]);

  const url = window.URL.createObjectURL(blob);

  const link = document.createElement("a");

  link.href = url;

  link.download = `Raw_Material_In_${month}.xlsx`;

  document.body.appendChild(link);

  link.click();

  link.remove();

  window.URL.revokeObjectURL(url);
};
