package com.example.cyberanalyst.logingest;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import com.fasterxml.jackson.databind.JsonNode;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

public final class LogDtos {
    private LogDtos() {
    }

    public record LogIngestionRequest(
            @NotNull LogFormat format,
            @NotBlank String source,
            @NotNull JsonNode payload,
            boolean analyze
    ) {
    }

    public record LogIngestionResponse(
            int accepted,
            boolean analysisQueued,
            List<UUID> logIds
    ) {
    }

    public record LogResponse(
            UUID id,
            String source,
            LogFormat format,
            String normalizedPayload,
            Instant eventTime,
            Instant createdAt
    ) {
        static LogResponse from(SecurityLog log) {
            return new LogResponse(
                    log.getId(),
                    log.getSource(),
                    log.getFormat(),
                    log.getNormalizedPayload(),
                    log.getEventTime(),
                    log.getCreatedAt()
            );
        }
    }

    public record SearchResponse(
            Map<String, Object> result
    ) {
    }
}
