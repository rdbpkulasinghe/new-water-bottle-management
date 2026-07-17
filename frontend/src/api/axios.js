import axios from "axios";

const api = axios.create({
  //baseURL: "http://65.1.110.191:5000/api",
  baseURL: "http://localhost:5001/api",
});

export default api;
