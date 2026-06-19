import { useEffect, useMemo, useState } from "react";
import { Alert, Box, Card, CardContent, LinearProgress, Stack, Typography } from "@mui/material";
import { Activity, AlertTriangle, GitBranch, ShieldCheck } from "lucide-react";
import { fetchIncidents, fetchIncidentStats } from "../api/client";
import { ChartPanel } from "../components/ChartPanel";
import { MetricCard } from "../components/MetricCard";
import { SeverityChip } from "../components/SeverityChip";
import type { Incident, IncidentStats } from "../types";

const emptyStats: IncidentStats = {
  totalIncidents: 0,
  riskDistribution: { LOW: 0, MEDIUM: 0, HIGH: 0, CRITICAL: 0 },
  topAttackTypes: {}
};

export function OverviewDashboard() {
  const [stats, setStats] = useState<IncidentStats>(emptyStats);
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([fetchIncidentStats(), fetchIncidents()])
      .then(([statsResponse, incidentResponse]) => {
        setStats(statsResponse);
        setIncidents(incidentResponse);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Dashboard data unavailable"))
      .finally(() => setLoading(false));
  }, []);

  const criticalCount = (stats.riskDistribution.CRITICAL || 0) + (stats.riskDistribution.HIGH || 0);
  const averageRisk = incidents.length ? Math.round(incidents.reduce((sum, incident) => sum + incident.riskScore, 0) / incidents.length) : 0;

  const riskOption = useMemo(
    () => ({
      tooltip: { trigger: "item" },
      color: ["#027a48", "#b54708", "#d92d20", "#7a271a"],
      series: [
        {
          type: "pie",
          radius: ["45%", "72%"],
          data: Object.entries(stats.riskDistribution).map(([name, value]) => ({ name, value })),
          label: { formatter: "{b}: {c}" }
        }
      ]
    }),
    [stats]
  );

  const attackOption = useMemo(
    () => ({
      tooltip: {},
      color: ["#006d77"],
      grid: { left: 36, right: 16, top: 20, bottom: 50 },
      xAxis: { type: "category", data: Object.keys(stats.topAttackTypes), axisLabel: { interval: 0, rotate: 30 } },
      yAxis: { type: "value" },
      series: [{ type: "bar", data: Object.values(stats.topAttackTypes), barMaxWidth: 36 }]
    }),
    [stats]
  );

  const timelineOption = useMemo(() => {
    const buckets = incidents.reduce<Record<string, number>>((acc, incident) => {
      const key = new Date(incident.createdAt).toISOString().slice(0, 10);
      acc[key] = (acc[key] || 0) + 1;
      return acc;
    }, {});
    return {
      tooltip: { trigger: "axis" },
      color: ["#d97706"],
      grid: { left: 36, right: 16, top: 20, bottom: 36 },
      xAxis: { type: "category", data: Object.keys(buckets) },
      yAxis: { type: "value" },
      series: [{ type: "line", smooth: true, data: Object.values(buckets), areaStyle: {} }]
    };
  }, [incidents]);

  const mapOption = useMemo(() => {
    const points = incidents.slice(0, 20).map((incident, index) => [
      -120 + ((index * 37) % 240),
      -45 + ((index * 23) % 90),
      incident.riskScore,
      incident.title
    ]);
    return {
      tooltip: { formatter: (params: { data: [number, number, number, string] }) => `${params.data[3]}<br/>Risk ${params.data[2]}` },
      grid: { left: 36, right: 24, top: 20, bottom: 36 },
      xAxis: { type: "value", min: -180, max: 180, name: "lon" },
      yAxis: { type: "value", min: -90, max: 90, name: "lat" },
      visualMap: { min: 0, max: 100, inRange: { color: ["#027a48", "#d97706", "#b42318"] }, show: false },
      series: [{ type: "scatter", symbolSize: (value: number[]) => Math.max(8, value[2] / 5), data: points }]
    };
  }, [incidents]);

  return (
    <Stack spacing={3}>
      <Box>
        <Typography variant="h4">Overview Dashboard</Typography>
        <Typography variant="body2" color="text.secondary">
          Incident posture, risk distribution, attack patterns, and agent activity.
        </Typography>
      </Box>
      {loading && <LinearProgress />}
      {error && <Alert severity="warning">{error}</Alert>}
      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "repeat(4, 1fr)" }, gap: 2 }}>
        <MetricCard label="Total incidents" value={stats.totalIncidents} helper="All tracked investigations" icon={ShieldCheck} />
        <MetricCard label="High or critical" value={criticalCount} helper="Needs active triage" icon={AlertTriangle} />
        <MetricCard label="Average risk" value={averageRisk} helper="0 to 100 score" icon={Activity} />
        <MetricCard label="Attack types" value={Object.keys(stats.topAttackTypes).length} helper="Mapped MITRE techniques" icon={GitBranch} />
      </Box>
      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", lg: "1fr 1fr" }, gap: 2 }}>
        <ChartPanel title="Risk Distribution" option={riskOption} />
        <ChartPanel title="Top Attack Types" option={attackOption} />
        <ChartPanel title="Incident Timeline" option={timelineOption} />
        <ChartPanel title="Threat Map" option={mapOption} />
      </Box>
      <Card>
        <CardContent>
          <Stack spacing={2}>
            <Typography variant="subtitle1">Recent Incidents</Typography>
            {incidents.slice(0, 5).map((incident) => (
              <Stack key={incident.id} direction={{ xs: "column", sm: "row" }} spacing={1.5} justifyContent="space-between" alignItems={{ xs: "flex-start", sm: "center" }}>
                <Box sx={{ minWidth: 0 }}>
                  <Typography variant="body2" noWrap>
                    {incident.title}
                  </Typography>
                  <Typography variant="caption" color="text.secondary" noWrap>
                    {incident.source || "unknown source"} · {new Date(incident.createdAt).toLocaleString()}
                  </Typography>
                </Box>
                <Stack direction="row" spacing={1} alignItems="center">
                  <SeverityChip severity={incident.severity} />
                  <Typography variant="body2">Risk {incident.riskScore}</Typography>
                </Stack>
              </Stack>
            ))}
          </Stack>
        </CardContent>
      </Card>
    </Stack>
  );
}
