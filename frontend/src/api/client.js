import axios from "axios";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:4501";

export const api = axios.create({
  baseURL: API_BASE_URL,
});

export const createBooking = (data) => api.post("/bookings", data);
export const getBookings = (params) => api.get("/bookings", { params });
export const getBooking = (id) => api.get(`/bookings/${id}`);
export const updateStatus = (id, status) =>
  api.patch(`/bookings/${id}/status`, { status });
export const assignBooking = (id, agentName, vehicleId) =>
  api.post(`/bookings/${id}/assign`, { agentName, vehicleId });
export const getDashboard = () => api.get("/dashboard");
