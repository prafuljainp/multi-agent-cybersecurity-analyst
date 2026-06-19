package com.example.cyberanalyst.logingest;

import com.example.cyberanalyst.ai.AiClient;
import com.example.cyberanalyst.ai.AiDtos;
import com.example.cyberanalyst.incident.Incident;
import com.example.cyberanalyst.incident.IncidentService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;
import java.util.concurrent.CompletableFuture;

@Service
public class AnalysisOrchestrator {
    private static final Logger log = LoggerFactory.getLogger(AnalysisOrchestrator.class);

    private final SecurityLogRepository logRepository;
    private final AiClient aiClient;
    private final IncidentService incidentService;

    public AnalysisOrchestrator(SecurityLogRepository logRepository, AiClient aiClient, IncidentService incidentService) {
        this.logRepository = logRepository;
        this.aiClient = aiClient;
        this.incidentService = incidentService;
    }

    @Async
    @Transactional
    public CompletableFuture<Void> analyze(List<UUID> logIds, String source) {
        List<SecurityLog> logs = logRepository.findAllById(logIds);
        if (logs.isEmpty()) {
            return CompletableFuture.completedFuture(null);
        }
        AiDtos.AiAnalysisResponse response = aiClient.analyze(logs, source);
        Incident incident = incidentService.createFromAnalysis(response, source);
        logs.forEach(logRecord -> logRecord.setIncident(incident));
        logRepository.saveAll(logs);
        log.info("Created incident {} from {} logs", incident.getId(), logs.size());
        return CompletableFuture.completedFuture(null);
    }
}
