package com.example.cyberanalyst;

import com.example.cyberanalyst.logingest.LogFormat;
import com.example.cyberanalyst.logingest.LogParserService;
import com.example.cyberanalyst.logingest.ParsedLogRecord;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class LogParserServiceTest {
    private final ObjectMapper objectMapper = new ObjectMapper();
    private final LogParserService parserService = new LogParserService(objectMapper);

    @Test
    void parsesQuotedCsvFieldsWithoutSplittingEmbeddedCommas() throws Exception {
        String payload = """
                timestamp,source,event_type,message
                2026-06-15T09:03:15Z,edr-04,malware_detected,"Detected suspicious hash, quarantined host"
                """;

        List<ParsedLogRecord> records = parserService.parse(LogFormat.CSV, "upload", payload);

        assertThat(records).hasSize(1);
        ParsedLogRecord record = records.get(0);
        JsonNode normalized = objectMapper.readTree(record.normalizedPayload());
        assertThat(normalized.get("message").asText()).isEqualTo("Detected suspicious hash, quarantined host");
        assertThat(normalized.get("ingest_source").asText()).isEqualTo("upload");
        assertThat(record.eventTime()).isEqualTo(Instant.parse("2026-06-15T09:03:15Z"));
    }
}
