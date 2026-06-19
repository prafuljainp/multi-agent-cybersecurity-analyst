import { useEffect, useMemo, useState } from "react";
import { Alert, Box, Card, CardContent, LinearProgress, Stack, Typography } from "@mui/material";
import { fetchIncidents } from "../api/client";
import { ChartPanel } from "../components/ChartPanel";
import type { Incident } from "../types";

export function ThreatIntelligence() {
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchIncidents()
      .then(setIncidents)
      .catch((err) => setError(err instanceof Error ? err.message : "Threat data unavailable"))
      .finally(() => setLoading(false));
  }, []);

  const techniqueCounts = useMemo(() => {
    return incidents.reduce<Record<string, number>>((acc, incident) => {
      incident.mitreTechniques.forEach((technique) => {
        acc[technique] = (acc[technique] || 0) + 1;
      });
      return acc;
    }, {});
  }, [incidents]);

  const radarOption = useMemo(
    () => ({
      color: ["#006d77"],
      radar: {
        indicator: [
          { name: "Credential", max: 10 },
          { name: "Privilege", max: 10 },
          { name: "C2", max: 10 },
          { name: "Exfil", max: 10 },
          { name: "Malware", max: 10 }
        ]
      },
      series: [
        {
          type: "radar",
          data: [
            {
              value: [
                techniqueCounts.T1110 || techniqueCounts.T1078 || 0,
                techniqueCounts.T1078 || 0,
                techniqueCounts.T1071 || 0,
                techniqueCounts.T1041 || 0,
                techniqueCounts.T1204 || 0
              ],
              name: "Mapped techniques"
            }
          ]
        }
      ]
    }),
    [techniqueCounts]
  );

  const barOption = useMemo(
    () => ({
      tooltip: {},
      color: ["#d97706"],
      grid: { left: 36, right: 16, top: 20, bottom: 50 },
      xAxis: { type: "category", data: Object.keys(techniqueCounts), axisLabel: { interval: 0, rotate: 30 } },
      yAxis: { type: "value" },
      series: [{ type: "bar", data: Object.values(techniqueCounts), barMaxWidth: 34 }]
    }),
    [techniqueCounts]
  );

  return (
    <Stack spacing={3}>
      <Box>
        <Typography variant="h4">Threat Intelligence</Typography>
        <Typography variant="body2" color="text.secondary">
          Reputation signals, MITRE ATT&CK mappings, and cited knowledge sources.
        </Typography>
      </Box>
      {loading && <LinearProgress />}
      {error && <Alert severity="warning">{error}</Alert>}
      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", lg: "1fr 1fr" }, gap: 2 }}>
        <ChartPanel title="Technique Coverage" option={radarOption} />
        <ChartPanel title="MITRE Technique Frequency" option={barOption} />
      </Box>
      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "repeat(3, 1fr)" }, gap: 2 }}>
        {Object.entries(techniqueCounts).map(([technique, count]) => (
          <Card key={technique}>
            <CardContent>
              <Stack spacing={1}>
                <Typography variant="h6">{technique}</Typography>
                <Typography variant="body2" color="text.secondary">
                  {count} linked incident{count === 1 ? "" : "s"}
                </Typography>
              </Stack>
            </CardContent>
          </Card>
        ))}
      </Box>
    </Stack>
  );
}
