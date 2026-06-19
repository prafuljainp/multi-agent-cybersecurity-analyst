import { useEffect, useState } from "react";
import { Alert, Box, Card, CardContent, LinearProgress, Stack, Table, TableBody, TableCell, TableHead, TableRow, Typography } from "@mui/material";
import { fetchIncidents } from "../api/client";
import { SeverityChip } from "../components/SeverityChip";
import type { Incident } from "../types";

export function IncidentManagement() {
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchIncidents()
      .then(setIncidents)
      .catch((err) => setError(err instanceof Error ? err.message : "Incidents unavailable"))
      .finally(() => setLoading(false));
  }, []);

  return (
    <Stack spacing={3}>
      <Box>
        <Typography variant="h4">Incident Management</Typography>
        <Typography variant="body2" color="text.secondary">
          Triage queue with AI-generated summaries, risk scores, and MITRE mappings.
        </Typography>
      </Box>
      {loading && <LinearProgress />}
      {error && <Alert severity="warning">{error}</Alert>}
      <Card>
        <CardContent sx={{ overflowX: "auto" }}>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Incident</TableCell>
                <TableCell>Severity</TableCell>
                <TableCell>Risk</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>MITRE</TableCell>
                <TableCell>Created</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {incidents.map((incident) => (
                <TableRow key={incident.id} hover>
                  <TableCell sx={{ minWidth: 260 }}>
                    <Typography variant="body2">{incident.title}</Typography>
                    <Typography variant="caption" color="text.secondary">
                      {incident.summary}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <SeverityChip severity={incident.severity} />
                  </TableCell>
                  <TableCell>{incident.riskScore}</TableCell>
                  <TableCell>{incident.status}</TableCell>
                  <TableCell>{incident.mitreTechniques.join(", ") || "Unmapped"}</TableCell>
                  <TableCell>{new Date(incident.createdAt).toLocaleString()}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </Stack>
  );
}
