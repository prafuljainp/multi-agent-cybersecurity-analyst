package com.example.cyberanalyst.incident;

import com.example.cyberanalyst.ai.AiDtos;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Arrays;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class IncidentService {
    private final IncidentRepository incidentRepository;

    public IncidentService(IncidentRepository incidentRepository) {
        this.incidentRepository = incidentRepository;
    }

    public List<IncidentDtos.IncidentResponse> list() {
        return incidentRepository.findAllByOrderByCreatedAtDesc().stream()
                .map(IncidentDtos.IncidentResponse::from)
                .toList();
    }

    public IncidentDtos.IncidentResponse get(UUID id) {
        return incidentRepository.findById(id)
                .map(IncidentDtos.IncidentResponse::from)
                .orElseThrow(() -> new IllegalArgumentException("Incident not found"));
    }

    @Transactional
    public Incident createFromAnalysis(AiDtos.AiAnalysisResponse response, String source) {
        Incident incident = new Incident();
        incident.setTitle(response.title() == null ? "AI detected security incident" : response.title());
        incident.setSummary(response.summary() == null ? "AI workflow completed without summary." : response.summary());
        incident.setRiskScore(Math.max(0, Math.min(100, response.riskScore())));
        incident.setSeverity(parseSeverity(response.severity(), incident.getRiskScore()));
        incident.setSource(source);
        incident.setMitreTechniques(String.join(",", response.mitreTechniques() == null ? List.of() : response.mitreTechniques()));
        return incidentRepository.save(incident);
    }

    public IncidentDtos.IncidentStatsResponse stats() {
        Map<String, Long> distribution = new LinkedHashMap<>();
        for (Severity severity : Severity.values()) {
            distribution.put(severity.name(), incidentRepository.countBySeverity(severity));
        }

        Map<String, Long> attackTypes = incidentRepository.findAll().stream()
                .flatMap(incident -> Arrays.stream((incident.getMitreTechniques() == null ? "" : incident.getMitreTechniques()).split(",")))
                .map(String::trim)
                .filter(value -> !value.isBlank())
                .collect(Collectors.groupingBy(value -> value, Collectors.counting()));

        return new IncidentDtos.IncidentStatsResponse(incidentRepository.count(), distribution, attackTypes);
    }

    private Severity parseSeverity(String severity, int riskScore) {
        if (severity != null) {
            try {
                return Severity.valueOf(severity.toUpperCase());
            } catch (IllegalArgumentException ignored) {
            }
        }
        if (riskScore >= 85) {
            return Severity.CRITICAL;
        }
        if (riskScore >= 65) {
            return Severity.HIGH;
        }
        if (riskScore >= 35) {
            return Severity.MEDIUM;
        }
        return Severity.LOW;
    }
}
