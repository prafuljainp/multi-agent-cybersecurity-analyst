package com.example.cyberanalyst.logingest;

import com.example.cyberanalyst.config.AppProperties;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.annotation.PostConstruct;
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
import java.util.Optional;

@Service
public class ElasticsearchLogIndexer {
    private static final Logger log = LoggerFactory.getLogger(ElasticsearchLogIndexer.class);

    private final AppProperties properties;
    private final ObjectMapper objectMapper;
    private final HttpClient httpClient = HttpClient.newBuilder()
            .version(HttpClient.Version.HTTP_1_1)
            .connectTimeout(Duration.ofSeconds(3))
            .build();

    public ElasticsearchLogIndexer(AppProperties properties, ObjectMapper objectMapper) {
        this.properties = properties;
        this.objectMapper = objectMapper;
    }

    @PostConstruct
    void ensureIndex() {
        try {
            HttpRequest existsRequest = HttpRequest.newBuilder(indexUri())
                    .method("HEAD", HttpRequest.BodyPublishers.noBody())
                    .timeout(Duration.ofSeconds(3))
                    .build();
            HttpResponse<Void> existsResponse = httpClient.send(existsRequest, HttpResponse.BodyHandlers.discarding());
            if (existsResponse.statusCode() >= 200 && existsResponse.statusCode() < 300) {
                return;
            }
            if (existsResponse.statusCode() != 404) {
                log.warn("Elasticsearch index check returned {}", existsResponse.statusCode());
                return;
            }
            String body = """
                    {
                      "mappings": {
                        "properties": {
                          "source": {"type": "keyword"},
                          "format": {"type": "keyword"},
                          "eventTime": {"type": "date"},
                          "payload": {"type": "object", "enabled": true}
                        }
                      }
                    }
                    """;
            HttpRequest request = HttpRequest.newBuilder(indexUri())
                    .PUT(HttpRequest.BodyPublishers.ofString(body))
                    .header("Content-Type", "application/json")
                    .timeout(Duration.ofSeconds(5))
                    .build();
            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() >= 300) {
                log.warn("Elasticsearch index initialization returned {}: {}", response.statusCode(), response.body());
            }
        } catch (Exception ex) {
            log.warn("Elasticsearch index initialization skipped: {}", ex.getMessage());
        }
    }

    public Optional<String> index(SecurityLog logRecord) {
        try {
            Map<String, Object> payload = objectMapper.readValue(logRecord.getNormalizedPayload(), new TypeReference<>() {
            });
            Map<String, Object> document = Map.of(
                    "id", logRecord.getId().toString(),
                    "source", logRecord.getSource(),
                    "format", logRecord.getFormat().name(),
                    "eventTime", logRecord.getEventTime() == null ? logRecord.getCreatedAt().toString() : logRecord.getEventTime().toString(),
                    "payload", payload
            );
            HttpRequest request = HttpRequest.newBuilder(indexUri("/_doc/" + logRecord.getId()))
                    .POST(HttpRequest.BodyPublishers.ofString(objectMapper.writeValueAsString(document)))
                    .header("Content-Type", "application/json")
                    .timeout(Duration.ofSeconds(5))
                    .build();
            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() >= 200 && response.statusCode() < 300) {
                return Optional.of(logRecord.getId().toString());
            }
            log.warn("Failed to index log {}: Elasticsearch returned {}: {}", logRecord.getId(), response.statusCode(), response.body());
        } catch (Exception ex) {
            log.warn("Failed to index log {}: {}", logRecord.getId(), ex.getMessage());
        }
        return Optional.empty();
    }

    public Map<String, Object> search(String query) {
        try {
            String queryText = query == null || query.isBlank() ? "*" : query;
            String body = """
                    {
                      "size": 50,
                      "query": {
                        "simple_query_string": {
                          "query": %s,
                          "fields": ["source", "format", "payload.*", "payload.message", "payload.raw_message"],
                          "default_operator": "and"
                        }
                      },
                      "sort": [{"eventTime": {"order": "desc"}}]
                    }
                    """.formatted(objectMapper.writeValueAsString(queryText));
            HttpRequest request = HttpRequest.newBuilder(indexUri("/_search"))
                    .POST(HttpRequest.BodyPublishers.ofString(body))
                    .header("Content-Type", "application/json")
                    .timeout(Duration.ofSeconds(5))
                    .build();
            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() >= 300) {
                return Map.of("error", "Elasticsearch returned " + response.statusCode(), "body", response.body(), "hits", Map.of("hits", List.of()));
            }
            return objectMapper.readValue(response.body(), new TypeReference<>() {
            });
        } catch (Exception ex) {
            log.warn("Elasticsearch search failed: {}", ex.getMessage());
            return Map.of("error", ex.getMessage(), "hits", Map.of("hits", List.of()));
        }
    }

    private URI indexUri() {
        return indexUri("");
    }

    private URI indexUri(String suffix) {
        return URI.create(properties.elasticsearchUrl() + "/" + properties.elasticsearchIndex() + suffix);
    }
}
