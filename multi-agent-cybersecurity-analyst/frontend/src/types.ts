export type Role = "ANALYST" | "ADMINISTRATOR";
export type Severity = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
export type IncidentStatus = "OPEN" | "INVESTIGATING" | "RESOLVED";
export type LogFormat = "JSON" | "CSV" | "SYSLOG" | "WINDOWS_EVENT";

export interface AuthResponse {
  token: string;
  email: string;
  role: Role;
}

export interface Incident {
  id: string;
  title: string;
  summary: string;
  severity: Severity;
  riskScore: number;
  status: IncidentStatus;
  source?: string;
  mitreTechniques: string[];
  createdAt: string;
  updatedAt: string;
}

export interface IncidentStats {
  totalIncidents: number;
  riskDistribution: Record<string, number>;
  topAttackTypes: Record<string, number>;
}

export interface SecurityLog {
  id: string;
  source: string;
  format: LogFormat;
  normalizedPayload: string;
  eventTime?: string;
  createdAt: string;
}

export interface Citation {
  doc_id: string;
  title: string;
  source_type: string;
  snippet: string;
  url?: string;
}

export interface ChatResponse {
  answer: string;
  citations: Citation[];
}
