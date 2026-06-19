import axios from "axios";
import type { AuthResponse, ChatResponse, Incident, IncidentStats, LogFormat, SecurityLog } from "../types";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "/api";

export const api = axios.create({
  baseURL: API_BASE_URL
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("cyber-token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export async function login(email: string, password: string): Promise<AuthResponse> {
  const { data } = await api.post<AuthResponse>("/auth/login", { email, password });
  localStorage.setItem("cyber-token", data.token);
  localStorage.setItem("cyber-user", JSON.stringify({ email: data.email, role: data.role }));
  return data;
}

export async function register(email: string, password: string): Promise<AuthResponse> {
  const { data } = await api.post<AuthResponse>("/auth/register", { email, password });
  localStorage.setItem("cyber-token", data.token);
  localStorage.setItem("cyber-user", JSON.stringify({ email: data.email, role: data.role }));
  return data;
}

export async function fetchIncidents(): Promise<Incident[]> {
  const { data } = await api.get<Incident[]>("/incidents");
  return data;
}

export async function fetchIncidentStats(): Promise<IncidentStats> {
  const { data } = await api.get<IncidentStats>("/incidents/stats");
  return data;
}

export async function fetchRecentLogs(): Promise<SecurityLog[]> {
  const { data } = await api.get<SecurityLog[]>("/logs/recent");
  return data;
}

export async function ingestLogs(format: LogFormat, source: string, payload: string, analyze = true) {
  const { data } = await api.post("/logs/ingest", { format, source, payload, analyze });
  return data;
}

export async function uploadLogFile(format: LogFormat, source: string, file: File, analyze = true) {
  const formData = new FormData();
  formData.append("format", format);
  formData.append("source", source);
  formData.append("analyze", String(analyze));
  formData.append("file", file);
  const { data } = await api.post("/logs/upload", formData);
  return data;
}

export async function simulateStream(count: number) {
  const { data } = await api.post(`/logs/stream/simulate?count=${count}`);
  return data;
}

export async function searchLogs(query: string) {
  const { data } = await api.get("/logs/search", { params: { query } });
  return data;
}

export async function askAnalyst(question: string, incidentId?: string): Promise<ChatResponse> {
  const { data } = await api.post<ChatResponse>("/ai/chat", { question, incidentId });
  return data;
}
