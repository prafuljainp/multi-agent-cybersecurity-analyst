import { Box, Card, CardContent, FormControlLabel, Stack, Switch, TextField, Typography } from "@mui/material";
import { Settings } from "lucide-react";

export function SystemSettings() {
  const user = JSON.parse(localStorage.getItem("cyber-user") || "{}") as { email?: string; role?: string };

  return (
    <Stack spacing={3}>
      <Box>
        <Typography variant="h4">System Settings</Typography>
        <Typography variant="body2" color="text.secondary">
          Local runtime configuration, model defaults, and secured integration settings.
        </Typography>
      </Box>
      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", lg: "1fr 1fr" }, gap: 2 }}>
        <Card>
          <CardContent>
            <Stack spacing={2}>
              <Stack direction="row" spacing={1.5} alignItems="center">
                <Settings size={22} color="#006d77" />
                <Typography variant="subtitle1">Local AI Runtime</Typography>
              </Stack>
              <TextField label="LLM model" defaultValue="qwen3:8b" fullWidth />
              <TextField label="Embedding model" defaultValue="bge-m3" fullWidth />
              <TextField label="Ollama URL" defaultValue="http://localhost:11434" fullWidth />
              <FormControlLabel control={<Switch defaultChecked />} label="Require citations for AI answers" />
            </Stack>
          </CardContent>
        </Card>
        <Card>
          <CardContent>
            <Stack spacing={2}>
              <Typography variant="subtitle1">Service Endpoints</Typography>
              <TextField label="Backend API" defaultValue="/api" fullWidth />
              <TextField label="FastAPI AI service" defaultValue="http://localhost:8000/api/v1" fullWidth />
              <TextField label="Qdrant" defaultValue="http://localhost:6333" fullWidth />
              <TextField label="Elasticsearch" defaultValue="http://localhost:9200" fullWidth />
            </Stack>
          </CardContent>
        </Card>
        <Card>
          <CardContent>
            <Stack spacing={2}>
              <Typography variant="subtitle1">Current Session</Typography>
              <TextField label="Email" value={user.email || ""} fullWidth InputProps={{ readOnly: true }} />
              <TextField label="Role" value={user.role || ""} fullWidth InputProps={{ readOnly: true }} />
              <FormControlLabel control={<Switch defaultChecked />} label="JWT authentication enabled" />
            </Stack>
          </CardContent>
        </Card>
        <Card>
          <CardContent>
            <Stack spacing={2}>
              <Typography variant="subtitle1">Threat Intelligence</Typography>
              <TextField label="AbuseIPDB key" type="password" placeholder="Configured through environment" fullWidth />
              <TextField label="AlienVault OTX key" type="password" placeholder="Configured through environment" fullWidth />
              <FormControlLabel control={<Switch defaultChecked />} label="Use MITRE ATT&CK retrieval" />
            </Stack>
          </CardContent>
        </Card>
      </Box>
    </Stack>
  );
}
