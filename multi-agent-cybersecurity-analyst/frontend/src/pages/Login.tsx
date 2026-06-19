import { FormEvent, useState } from "react";
import { Alert, Box, Button, Card, CardContent, Link, Stack, TextField, Typography } from "@mui/material";
import { ShieldAlert } from "lucide-react";
import { login, register } from "../api/client";

export function Login({ onAuthenticated }: { onAuthenticated: () => void }) {
  const registrationEnabled = import.meta.env.VITE_REGISTRATION_ENABLED === "true";
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setLoading(true);
    setError(null);
    try {
      if (mode === "login") {
        await login(email, password);
      } else {
        await register(email, password);
      }
      onAuthenticated();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box sx={{ minHeight: "100vh", display: "grid", placeItems: "center", bgcolor: "background.default", p: 2 }}>
      <Card sx={{ width: "100%", maxWidth: 420 }}>
        <CardContent>
          <Stack spacing={2.5} component="form" onSubmit={submit}>
            <Stack direction="row" spacing={1.5} alignItems="center">
              <ShieldAlert size={32} color="#006d77" />
              <Box>
                <Typography variant="h5">Cyber Analyst</Typography>
                <Typography variant="body2" color="text.secondary">
                  Local SOC workspace
                </Typography>
              </Box>
            </Stack>
            {error && <Alert severity="error">{error}</Alert>}
            <TextField label="Email" value={email} onChange={(event) => setEmail(event.target.value)} type="email" autoComplete="username" required fullWidth />
            <TextField label="Password" value={password} onChange={(event) => setPassword(event.target.value)} type="password" autoComplete="current-password" required fullWidth />
            <Button type="submit" variant="contained" disabled={loading}>
              {loading ? "Working" : mode === "login" ? "Sign in" : "Create account"}
            </Button>
            {registrationEnabled && (
              <Typography variant="body2" color="text.secondary">
                {mode === "login" ? "Need an analyst account? " : "Already have an account? "}
                <Link component="button" type="button" onClick={() => setMode(mode === "login" ? "register" : "login")}>
                  {mode === "login" ? "Register" : "Sign in"}
                </Link>
              </Typography>
            )}
          </Stack>
        </CardContent>
      </Card>
    </Box>
  );
}
