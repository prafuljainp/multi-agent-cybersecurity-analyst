import { ChangeEvent, useEffect, useMemo, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  FormControl,
  InputLabel,
  LinearProgress,
  MenuItem,
  Select,
  Stack,
  TextField,
  Tooltip,
  Typography
} from "@mui/material";
import { FileUp, Play, Search, Send } from "lucide-react";
import { fetchRecentLogs, ingestLogs, searchLogs, simulateStream, uploadLogFile } from "../api/client";
import { ChartPanel } from "../components/ChartPanel";
import type { LogFormat, SecurityLog } from "../types";

export function LogExplorer() {
  const [format, setFormat] = useState<LogFormat>("JSON");
  const [source, setSource] = useState("manual-ingest");
  const [payload, setPayload] = useState("[{\"timestamp\":\"2026-06-15T08:10:21Z\",\"event_type\":\"failed_login\",\"username\":\"jdoe\",\"src_ip\":\"203.0.113.44\",\"message\":\"Failed VPN login\"}]");
  const [file, setFile] = useState<File | null>(null);
  const [logs, setLogs] = useState<SecurityLog[]>([]);
  const [query, setQuery] = useState("*");
  const [searchResult, setSearchResult] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const refreshLogs = () => fetchRecentLogs().then(setLogs).catch(() => setLogs([]));

  useEffect(() => {
    refreshLogs();
  }, []);

  const submitPayload = async () => {
    setLoading(true);
    setNotice(null);
    try {
      const response = await ingestLogs(format, source, payload, true);
      setNotice(`Accepted ${response.accepted} log events. Analysis queued: ${response.analysisQueued}.`);
      await refreshLogs();
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "Ingestion failed");
    } finally {
      setLoading(false);
    }
  };

  const submitFile = async () => {
    if (!file) {
      setNotice("Select a file first.");
      return;
    }
    setLoading(true);
    setNotice(null);
    try {
      const response = await uploadLogFile(format, source, file, true);
      setNotice(`Accepted ${response.accepted} log events from ${file.name}.`);
      await refreshLogs();
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setLoading(false);
    }
  };

  const runSimulation = async () => {
    setLoading(true);
    setNotice(null);
    try {
      const response = await simulateStream(12);
      setNotice(`Simulated ${response.accepted} streaming events.`);
      await refreshLogs();
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "Simulation failed");
    } finally {
      setLoading(false);
    }
  };

  const runSearch = async () => {
    setLoading(true);
    try {
      const response = await searchLogs(query);
      setSearchResult(JSON.stringify(response.result, null, 2));
    } catch (err) {
      setSearchResult(err instanceof Error ? err.message : "Search failed");
    } finally {
      setLoading(false);
    }
  };

  const volumeOption = useMemo(() => {
    const counts = logs.reduce<Record<string, number>>((acc, log) => {
      acc[log.source] = (acc[log.source] || 0) + 1;
      return acc;
    }, {});
    return {
      tooltip: {},
      color: ["#006d77"],
      grid: { left: 36, right: 16, top: 20, bottom: 56 },
      xAxis: { type: "category", data: Object.keys(counts), axisLabel: { interval: 0, rotate: 30 } },
      yAxis: { type: "value" },
      series: [{ type: "bar", data: Object.values(counts), barMaxWidth: 34 }]
    };
  }, [logs]);

  return (
    <Stack spacing={3}>
      <Box>
        <Typography variant="h4">Log Explorer</Typography>
        <Typography variant="body2" color="text.secondary">
          Upload, ingest, simulate, and search normalized security events.
        </Typography>
      </Box>
      {loading && <LinearProgress />}
      {notice && <Alert severity={notice.toLowerCase().includes("failed") ? "error" : "info"}>{notice}</Alert>}
      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", lg: "1fr 1fr" }, gap: 2 }}>
        <Card>
          <CardContent>
            <Stack spacing={2}>
              <Typography variant="subtitle1">Ingestion</Typography>
              <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
                <FormControl fullWidth>
                  <InputLabel>Format</InputLabel>
                  <Select label="Format" value={format} onChange={(event) => setFormat(event.target.value as LogFormat)}>
                    <MenuItem value="JSON">JSON</MenuItem>
                    <MenuItem value="CSV">CSV</MenuItem>
                    <MenuItem value="SYSLOG">Syslog</MenuItem>
                    <MenuItem value="WINDOWS_EVENT">Windows Event</MenuItem>
                  </Select>
                </FormControl>
                <TextField label="Source" value={source} onChange={(event) => setSource(event.target.value)} fullWidth />
              </Stack>
              <TextField
                label="Payload"
                value={payload}
                onChange={(event) => setPayload(event.target.value)}
                multiline
                minRows={8}
                fullWidth
                sx={{ "& textarea": { fontFamily: "monospace" } }}
              />
              <Stack direction={{ xs: "column", sm: "row" }} spacing={1}>
                <Button startIcon={<Send size={18} />} variant="contained" onClick={submitPayload}>
                  Ingest
                </Button>
                <Button component="label" startIcon={<FileUp size={18} />} variant="outlined">
                  Select file
                  <input hidden type="file" onChange={(event: ChangeEvent<HTMLInputElement>) => setFile(event.target.files?.[0] || null)} />
                </Button>
                <Tooltip title={file ? file.name : "No file selected"}>
                  <Button startIcon={<FileUp size={18} />} variant="outlined" onClick={submitFile}>
                    Upload
                  </Button>
                </Tooltip>
                <Button startIcon={<Play size={18} />} variant="outlined" onClick={runSimulation}>
                  Simulate
                </Button>
              </Stack>
            </Stack>
          </CardContent>
        </Card>
        <Card>
          <CardContent>
            <Stack spacing={2}>
              <Typography variant="subtitle1">Search</Typography>
              <Stack direction={{ xs: "column", sm: "row" }} spacing={1}>
                <TextField label="Query" value={query} onChange={(event) => setQuery(event.target.value)} fullWidth />
                <Button startIcon={<Search size={18} />} variant="contained" onClick={runSearch}>
                  Search
                </Button>
              </Stack>
              <TextField
                value={searchResult}
                multiline
                minRows={12}
                fullWidth
                InputProps={{ readOnly: true }}
                sx={{ "& textarea": { fontFamily: "monospace", fontSize: 13 } }}
              />
            </Stack>
          </CardContent>
        </Card>
      </Box>
      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", lg: "1fr 1fr" }, gap: 2 }}>
        <ChartPanel title="Log Volume by Source" option={volumeOption} />
        <Card>
          <CardContent>
            <Stack spacing={2}>
              <Typography variant="subtitle1">Recent Logs</Typography>
              {logs.slice(0, 8).map((log) => (
                <Box key={log.id} sx={{ borderBottom: "1px solid #e4e7ec", pb: 1 }}>
                  <Typography variant="body2">{log.source} · {log.format}</Typography>
                  <Typography variant="caption" color="text.secondary" sx={{ display: "block", overflowWrap: "anywhere" }}>
                    {log.normalizedPayload}
                  </Typography>
                </Box>
              ))}
            </Stack>
          </CardContent>
        </Card>
      </Box>
    </Stack>
  );
}
