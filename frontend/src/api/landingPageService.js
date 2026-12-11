import api from "./axios.js";

export const getLandingPage = (eventId) =>
  api.get(`/events/${eventId}/landing-page`).then((res) => res.data);

export const saveLandingPage = (eventId, config) =>
  api.put(`/events/${eventId}/landing-page`, config).then((res) => res.data);

export const uploadLandingImage = (eventId, file) => {
  const formData = new FormData();
  formData.append("file", file);
  return api
    .post(`/events/${eventId}/landing-page/images`, formData)
    .then((res) => res.data);
};