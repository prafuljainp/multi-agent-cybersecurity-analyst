package com.example.cyberanalyst.logingest;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import org.apache.commons.csv.CSVFormat;
import org.apache.commons.csv.CSVParser;
import org.apache.commons.csv.CSVRecord;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.io.StringReader;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeFormatterBuilder;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Service
public class LogParserService {
    private static final Pattern SYSLOG_PATTERN = Pattern.compile(
            "^(?<month>[A-Z][a-z]{2})\\s+(?<day>\\d{1,2})\\s+(?<time>\\d{2}:\\d{2}:\\d{2})\\s+(?<host>\\S+)\\s+(?<process>[^:]+):\\s+(?<message>.*)$"
    );
    private static final DateTimeFormatter SYSLOG_TIME = new DateTimeFormatterBuilder()
            .parseCaseInsensitive()
            .appendPattern("MMM d HH:mm:ss yyyy")
            .toFormatter(Locale.ENGLISH);

    private final ObjectMapper objectMapper;

    public LogParserService(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
    }

    public List<ParsedLogRecord> parse(LogFormat format, String source, String payload) {
        return switch (format) {
            case JSON -> parseJson(source, payload, LogFormat.JSON);
            case WINDOWS_EVENT -> parseJson(source, payload, LogFormat.WINDOWS_EVENT);
            case CSV -> parseCsv(source, payload);
            case SYSLOG -> parseSyslog(source, payload);
        };
    }

    private List<ParsedLogRecord> parseJson(String source, String payload, LogFormat format) {
        try {
            JsonNode root = objectMapper.readTree(payload);
            List<ParsedLogRecord> records = new ArrayList<>();
            if (root.isArray()) {
                for (JsonNode node : root) {
                    records.add(toParsedJsonRecord(source, format, node));
                }
            } else {
                records.add(toParsedJsonRecord(source, format, root));
            }
            return records;
        } catch (JsonProcessingException ex) {
            throw new IllegalArgumentException("Invalid JSON payload", ex);
        }
    }

    private ParsedLogRecord toParsedJsonRecord(String source, LogFormat format, JsonNode node) throws JsonProcessingException {
        ObjectNode normalized = node.deepCopy();
        normalized.put("ingest_source", source);
        normalized.put("ingest_format", format.name());
        return new ParsedLogRecord(
                source,
                format,
                objectMapper.writeValueAsString(node),
                objectMapper.writeValueAsString(normalized),
                extractTime(node)
        );
    }

    private List<ParsedLogRecord> parseCsv(String source, String payload) {
        CSVFormat format = CSVFormat.DEFAULT.builder()
                .setHeader()
                .setSkipHeaderRecord(true)
                .setTrim(true)
                .build();
        try (CSVParser parser = new CSVParser(new StringReader(payload), format)) {
            if (parser.getHeaderMap().isEmpty()) {
                return List.of();
            }
            List<ParsedLogRecord> records = new ArrayList<>();
            for (CSVRecord record : parser) {
                Map<String, String> normalized = new LinkedHashMap<>();
                for (String header : parser.getHeaderNames()) {
                    String value = record.isMapped(header) && record.isSet(header) ? record.get(header).trim() : "";
                    normalized.put(header.trim(), value);
                }
                normalized.put("ingest_source", source);
                normalized.put("ingest_format", LogFormat.CSV.name());
                String json = objectMapper.writeValueAsString(normalized);
                records.add(new ParsedLogRecord(source, LogFormat.CSV, record.toString(), json, extractTime(objectMapper.valueToTree(normalized))));
            }
            return records;
        } catch (IOException ex) {
            throw new IllegalArgumentException("Invalid CSV payload", ex);
        }
    }

    private List<ParsedLogRecord> parseSyslog(String source, String payload) {
        List<ParsedLogRecord> records = new ArrayList<>();
        for (String line : payload.split("\\R")) {
            if (line.isBlank()) {
                continue;
            }
            Matcher matcher = SYSLOG_PATTERN.matcher(line);
            ObjectNode normalized = objectMapper.createObjectNode();
            normalized.put("ingest_source", source);
            normalized.put("ingest_format", LogFormat.SYSLOG.name());
            normalized.put("raw_message", line);
            Instant eventTime = null;
            if (matcher.matches()) {
                normalized.put("host", matcher.group("host"));
                normalized.put("process", matcher.group("process"));
                normalized.put("message", matcher.group("message"));
                eventTime = parseSyslogInstant(matcher.group("month"), matcher.group("day"), matcher.group("time"));
                normalized.put("timestamp", eventTime.toString());
            }
            try {
                records.add(new ParsedLogRecord(source, LogFormat.SYSLOG, line, objectMapper.writeValueAsString(normalized), eventTime));
            } catch (JsonProcessingException ex) {
                throw new IllegalArgumentException("Invalid syslog payload", ex);
            }
        }
        return records;
    }

    private Instant extractTime(JsonNode node) {
        for (String field : List.of("timestamp", "@timestamp", "TimeCreated", "event_time", "time")) {
            JsonNode value = node.get(field);
            if (value != null && value.isTextual()) {
                try {
                    return Instant.parse(value.asText());
                } catch (RuntimeException ignored) {
                }
            }
        }
        return null;
    }

    private Instant parseSyslogInstant(String month, String day, String time) {
        String value = "%s %s %s %d".formatted(month, day, time, LocalDateTime.now(ZoneOffset.UTC).getYear());
        return LocalDateTime.parse(value, SYSLOG_TIME).toInstant(ZoneOffset.UTC);
    }
}
