package com.example.cyberanalyst.ai;

import com.example.cyberanalyst.config.AppProperties;
import com.example.cyberanalyst.logingest.SecurityLog;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
public class AiClient {
    private static final Logger log = LoggerFactory.getLogger(AiClient.class);

    private final AppProperties properties;
    private final ObjectMapper objectMapper;
    private final HttpClient httpClient = HttpClient.newBuilder()
            .version(HttpClient.Version.HTTP_1_1)
            .connectTimeout(Duration.ofSeconds(5))
            .build();

    public AiClient(AppProperties properties, ObjectMapper objectMapper) {
        this.properties = properties;
        this.objectMapper = objectMapper;
    }

    public AiDtos.AiAnalysisResponse analyze(List<SecurityLog> logs, String source) {
        try {
            List<Map<String, Object>> payloads = logs.stream()
                    .map(this::toMap)
                    .toList();
            AiDtos.AiAnalysisRequest requestBody = new AiDtos.AiAnalysisRequest(payloads, source);
            HttpRequest request = requestBuilder("/api/v1/analyze")
                    .POST(HttpRequest.BodyPublishers.ofString(objectMapper.writeValueAsString(requestBody)))
                    .header("Content-Type", "application/json")
                    .timeout(Duration.ofSeconds(60))
                    .build();
            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() >= 300) {
                throw new IllegalStateException("AI analysis failed with status " + response.statusCode() + ": " + response.body());
            }
            return objectMapper.readValue(response.body(), AiDtos.AiAnalysisResponse.class);
        } catch (Exception ex) {
            log.warn("AI analysis unavailable: {}", ex.getMessage());
            return new AiDtos.AiAnalysisResponse(
                    "Queued log batch requires analyst review",
                    "AI service could not complete analysis. Review indexed logs and retry from the incident workflow.",
                    35,
                    "MEDIUM",
                    List.of(),
                    Map.of("error", ex.getMessage()),
                    List.of(),
                    List.of()
            );
        }
    }

    public AiDtos.AiChatResponse chat(String question, UUID incidentId) {
        try {
            AiDtos.AiChatRequest body = new AiDtos.AiChatRequest(question, incidentId);
            HttpRequest request = requestBuilder("/api/v1/chat")
                    .POST(HttpRequest.BodyPublishers.ofString(objectMapper.writeValueAsString(body)))
                    .header("Content-Type", "application/json")
                    .timeout(Duration.ofSeconds(60))
                    .build();
            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() >= 300) {
                throw new IllegalStateException("AI chat failed with status " + response.statusCode());
            }
            return objectMapper.readValue(response.body(), AiDtos.AiChatResponse.class);
        } catch (Exception ex) {
            log.warn("AI chat unavailable: {}", ex.getMessage());
            return new AiDtos.AiChatResponse(
                    "The AI service is unavailable. Please verify FastAPI, Qdrant, and Ollama are running, then retry.",
                    List.of()
            );
        }
    }

    private Map<String, Object> toMap(SecurityLog log) {
        try {
            Map<String, Object> payload = objectMapper.readValue(log.getNormalizedPayload(), new TypeReference<>() {
            });
            payload.put("log_id", log.getId().toString());
            return payload;
        } catch (Exception ex) {
            return Map.of("log_id", log.getId().toString(), "raw", log.getRawPayload());
        }
    }

    private URI uri(String path) {
        return URI.create(properties.aiServiceUrl() + path);
    }

    private HttpRequest.Builder requestBuilder(String path) {
        HttpRequest.Builder builder = HttpRequest.newBuilder(uri(path));
        if (properties.aiServiceApiKey() != null && !properties.aiServiceApiKey().isBlank()) {
            builder.header("X-Service-Token", properties.aiServiceApiKey());
        }
        return builder;
    }
}
