import { Chip } from "@mui/material";
import type { Severity } from "../types";

const colors: Record<Severity, "default" | "success" | "warning" | "error"> = {
  LOW: "success",
  MEDIUM: "warning",
  HIGH: "error",
  CRITICAL: "error"
};

export function SeverityChip({ severity }: { severity: Severity }) {
  return <Chip size="small" color={colors[severity]} label={severity} variant={severity === "CRITICAL" ? "filled" : "outlined"} />;
}
