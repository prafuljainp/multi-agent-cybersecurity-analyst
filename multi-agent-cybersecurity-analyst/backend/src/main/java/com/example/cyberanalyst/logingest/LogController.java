package com.example.cyberanalyst.logingest;

import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import com.fasterxml.jackson.databind.node.TextNode;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.List;
import java.util.stream.IntStream;

@RestController
@RequestMapping("/api/logs")
@Tag(name = "Log Ingestion")
@SecurityRequirement(name = "bearerAuth")
public class LogController {
    private final LogIngestionService ingestionService;

    public LogController(LogIngestionService ingestionService) {
        this.ingestionService = ingestionService;
    }

    @PostMapping("/ingest")
    public LogDtos.LogIngestionResponse ingest(@Valid @RequestBody LogDtos.LogIngestionRequest request) {
        return ingestionService.ingest(request);
    }

    @PostMapping(value = "/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public LogDtos.LogIngestionResponse upload(
            @RequestParam LogFormat format,
            @RequestParam(defaultValue = "uploaded-file") String source,
            @RequestParam(defaultValue = "true") boolean analyze,
            @RequestParam MultipartFile file
    ) throws IOException {
        String payload = new String(file.getBytes(), StandardCharsets.UTF_8);
        return ingestionService.ingest(new LogDtos.LogIngestionRequest(format, source, TextNode.valueOf(payload), analyze));
    }

    @PostMapping("/stream/simulate")
    public LogDtos.LogIngestionResponse simulateStream(
            @RequestParam(defaultValue = "stream-simulator") String source,
            @RequestParam(defaultValue = "10") int count
    ) {
        int boundedCount = Math.max(1, Math.min(100, count));
        String payload = IntStream.range(0, boundedCount)
                .mapToObj(index -> """
                        {"timestamp":"%s","source":"%s","event_type":"%s","username":"demo-user","src_ip":"203.0.113.%d","message":"Simulated event %d"}
                        """.formatted(
                        Instant.now().minusSeconds((long) index * 30),
                        source,
                        index % 4 == 0 ? "failed_login" : index % 7 == 0 ? "privilege_escalation" : "network_connection",
                        40 + (index % 8),
                        index
                ).trim())
                .collect(java.util.stream.Collectors.joining(",", "[", "]"));
        return ingestionService.ingest(new LogDtos.LogIngestionRequest(LogFormat.JSON, source, TextNode.valueOf(payload), true));
    }

    @GetMapping("/recent")
    public List<LogDtos.LogResponse> recent() {
        return ingestionService.recent();
    }

    @GetMapping("/search")
    public LogDtos.SearchResponse search(@RequestParam(defaultValue = "*") String query) {
        return ingestionService.search(query);
    }
}
