import api from "./axios.js";

const base = (eventId) => `/events/${eventId}`;

export const getTicketCategories = (eventId) =>
  api.get(`${base(eventId)}/ticket-categories`).then((res) => res.data);

export const createTicketCategory = (eventId, payload) =>
  api.post(`${base(eventId)}/ticket-categories`, payload).then((res) => res.data);

export const updateTicketCategory = (eventId, categoryId, payload) =>
  api.put(`${base(eventId)}/ticket-categories/${categoryId}`, payload).then((res) => res.data);

export const deleteTicketCategory = (eventId, categoryId) =>
  api.delete(`${base(eventId)}/ticket-categories/${categoryId}`).then(() => undefined);

export const getRegistrationForm = (eventId) =>
  api.get(`${base(eventId)}/registration-form`).then((res) => res.data);

export const saveRegistrationForm = (eventId, config) =>
  api.put(`${base(eventId)}/registration-form`, config).then((res) => res.data);