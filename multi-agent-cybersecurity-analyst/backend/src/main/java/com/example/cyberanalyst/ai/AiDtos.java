package com.example.cyberanalyst.ai;

import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.validation.constraints.NotBlank;

import java.util.List;
import java.util.Map;
import java.util.UUID;

public final class AiDtos {
    private AiDtos() {
    }

    public record AiAnalysisRequest(
            List<Map<String, Object>> logs,
            String source
    ) {
    }

    public record AiAnalysisResponse(
            String title,
            String summary,
            @JsonProperty("risk_score") int riskScore,
            String severity,
            @JsonProperty("mitre_techniques") List<String> mitreTechniques,
            Map<String, Object> report,
            List<Map<String, Object>> traces,
            List<Map<String, Object>> citations
    ) {
    }

    public record AiChatRequest(
            @NotBlank String question,
            UUID incidentId
    ) {
    }

    public record AiChatResponse(
            String answer,
            List<Map<String, Object>> citations
    ) {
    }
}
