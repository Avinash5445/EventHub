import api from "./axios.js";

export const getPublicEvent = (slug) =>
  api.get(`/public/events/${encodeURIComponent(slug)}`).then((res) => res.data);

export const registerForEvent = (slug, payload) =>
  api
    .post(`/public/events/${encodeURIComponent(slug)}/registrations`, payload)
    .then((res) => res.data);