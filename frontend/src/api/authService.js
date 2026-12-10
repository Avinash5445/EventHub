import api from "./axios.js";

export const signup = (formData) =>
  api.post("/auth/signup", formData).then((res) => res.data);

export const login = (payload) =>
  api.post("/auth/login", payload).then((res) => res.data);

export const getCurrentOrganization = () =>
  api.get("/organizations/me").then((res) => res.data);