import { FormEvent, useState } from "react";
import { Alert, Box, Button, Card, CardContent, Chip, CircularProgress, Stack, TextField, Typography } from "@mui/material";
import { Bot, Send, User } from "lucide-react";
import { askAnalyst } from "../api/client";
import type { Citation } from "../types";

interface Message {
  role: "user" | "assistant";
  content: string;
  citations?: Citation[];
}

export function AiChat() {
  const [question, setQuestion] = useState("Summarize today's critical incidents.");
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!question.trim()) {
      return;
    }
    const currentQuestion = question.trim();
    setMessages((items) => [...items, { role: "user", content: currentQuestion }]);
    setQuestion("");
    setLoading(true);
    setError(null);
    try {
      const response = await askAnalyst(currentQuestion);
      setMessages((items) => [...items, { role: "assistant", content: response.answer, citations: response.citations }]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "AI chat failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Stack spacing={3}>
      <Box>
        <Typography variant="h4">AI Analyst Chat</Typography>
        <Typography variant="body2" color="text.secondary">
          Natural language investigation with retrieved citations.
        </Typography>
      </Box>
      {error && <Alert severity="error">{error}</Alert>}
      <Card>
        <CardContent>
          <Stack spacing={2} sx={{ minHeight: 480 }}>
            <Stack spacing={1.5} sx={{ flex: 1 }}>
              {messages.map((message, index) => (
                <Stack
                  key={`${message.role}-${index}`}
                  direction="row"
                  spacing={1.5}
                  alignItems="flex-start"
                  justifyContent={message.role === "user" ? "flex-end" : "flex-start"}
                >
                  {message.role === "assistant" && <Bot size={22} color="#006d77" />}
                  <Box
                    sx={{
                      maxWidth: 820,
                      bgcolor: message.role === "user" ? "primary.main" : "#f2f4f7",
                      color: message.role === "user" ? "primary.contrastText" : "text.primary",
                      borderRadius: 1,
                      px: 2,
                      py: 1.5,
                      overflowWrap: "anywhere"
                    }}
                  >
                    <Typography variant="body2" sx={{ whiteSpace: "pre-wrap" }}>
                      {message.content}
                    </Typography>
                    {message.citations && message.citations.length > 0 && (
                      <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ mt: 1 }}>
                        {message.citations.map((citation) => (
                          <Chip key={citation.doc_id} size="small" label={citation.doc_id} />
                        ))}
                      </Stack>
                    )}
                  </Box>
                  {message.role === "user" && <User size={22} color="#667085" />}
                </Stack>
              ))}
              {loading && (
                <Stack direction="row" spacing={1} alignItems="center">
                  <CircularProgress size={18} />
                  <Typography variant="body2" color="text.secondary">
                    Analyzing
                  </Typography>
                </Stack>
              )}
            </Stack>
            <Stack component="form" direction={{ xs: "column", sm: "row" }} spacing={1} onSubmit={submit}>
              <TextField value={question} onChange={(event) => setQuestion(event.target.value)} fullWidth placeholder="Ask about incidents, indicators, risk, remediation, or MITRE techniques" />
              <Button type="submit" variant="contained" endIcon={<Send size={18} />}>
                Send
              </Button>
            </Stack>
          </Stack>
        </CardContent>
      </Card>
    </Stack>
  );
}
