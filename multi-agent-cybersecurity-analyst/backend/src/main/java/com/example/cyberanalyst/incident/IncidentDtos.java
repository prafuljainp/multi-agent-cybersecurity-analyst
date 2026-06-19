package com.example.cyberanalyst.incident;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

public final class IncidentDtos {
    private IncidentDtos() {
    }

    public record IncidentResponse(
            UUID id,
            String title,
            String summary,
            Severity severity,
            int riskScore,
            IncidentStatus status,
            String source,
            List<String> mitreTechniques,
            Instant createdAt,
            Instant updatedAt
    ) {
        static IncidentResponse from(Incident incident) {
            List<String> techniques = incident.getMitreTechniques() == null || incident.getMitreTechniques().isBlank()
                    ? List.of()
                    : List.of(incident.getMitreTechniques().split(","));
            return new IncidentResponse(
                    incident.getId(),
                    incident.getTitle(),
                    incident.getSummary(),
                    incident.getSeverity(),
                    incident.getRiskScore(),
                    incident.getStatus(),
                    incident.getSource(),
                    techniques.stream().map(String::trim).filter(s -> !s.isBlank()).toList(),
                    incident.getCreatedAt(),
                    incident.getUpdatedAt()
            );
        }
    }

    public record IncidentStatsResponse(
            long totalIncidents,
            Map<String, Long> riskDistribution,
            Map<String, Long> topAttackTypes
    ) {
    }
}
