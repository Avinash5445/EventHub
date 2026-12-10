import api from "./axios.js";

export const createEvent = (formData) =>
  api.post("/events", formData).then((res) => res.data);

export const getEvents = () => api.get("/events").then((res) => res.data);

export const getEvent = (id) => api.get(`/events/${id}`).then((res) => res.data);

export const getDashboardStats = () =>
  api.get("/dashboard/stats").then((res) => res.data);