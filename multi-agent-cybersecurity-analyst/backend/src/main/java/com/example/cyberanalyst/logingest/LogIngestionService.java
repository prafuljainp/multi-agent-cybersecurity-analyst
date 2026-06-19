package com.example.cyberanalyst.logingest;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
public class LogIngestionService {
    private final LogParserService parserService;
    private final SecurityLogRepository logRepository;
    private final ElasticsearchLogIndexer logIndexer;
    private final AnalysisOrchestrator analysisOrchestrator;
    private final ObjectMapper objectMapper;

    public LogIngestionService(
            LogParserService parserService,
            SecurityLogRepository logRepository,
            ElasticsearchLogIndexer logIndexer,
            AnalysisOrchestrator analysisOrchestrator,
            ObjectMapper objectMapper
    ) {
        this.parserService = parserService;
        this.logRepository = logRepository;
        this.logIndexer = logIndexer;
        this.analysisOrchestrator = analysisOrchestrator;
        this.objectMapper = objectMapper;
    }

    @Transactional
    public LogDtos.LogIngestionResponse ingest(LogDtos.LogIngestionRequest request) {
        List<SecurityLog> logs = parserService.parse(request.format(), request.source(), payloadAsString(request)).stream()
                .map(this::toEntity)
                .toList();
        List<SecurityLog> saved = logRepository.saveAll(logs);
        saved.forEach(logRecord -> logIndexer.index(logRecord).ifPresent(logRecord::setIndexedDocumentId));
        logRepository.saveAll(saved);
        List<UUID> ids = saved.stream().map(SecurityLog::getId).toList();
        if (request.analyze()) {
            analysisOrchestrator.analyze(ids, request.source());
        }
        return new LogDtos.LogIngestionResponse(saved.size(), request.analyze(), ids);
    }

    public List<LogDtos.LogResponse> recent() {
        return logRepository.findTop50ByOrderByCreatedAtDesc().stream()
                .map(LogDtos.LogResponse::from)
                .toList();
    }

    public LogDtos.SearchResponse search(String query) {
        return new LogDtos.SearchResponse(logIndexer.search(query));
    }

    private SecurityLog toEntity(ParsedLogRecord parsed) {
        SecurityLog log = new SecurityLog();
        log.setSource(parsed.source());
        log.setFormat(parsed.format());
        log.setRawPayload(parsed.rawPayload());
        log.setNormalizedPayload(parsed.normalizedPayload());
        log.setEventTime(parsed.eventTime());
        return log;
    }

    private String payloadAsString(LogDtos.LogIngestionRequest request) {
        if (request.payload().isTextual()) {
            return request.payload().asText();
        }
        try {
            return objectMapper.writeValueAsString(request.payload());
        } catch (JsonProcessingException ex) {
            throw new IllegalArgumentException("Payload could not be serialized", ex);
        }
    }
}
