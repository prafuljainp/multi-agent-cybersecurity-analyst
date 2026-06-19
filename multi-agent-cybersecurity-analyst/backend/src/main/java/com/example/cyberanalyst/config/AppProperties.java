package com.example.cyberanalyst.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.util.List;

/**
 * Application-level integration settings loaded from environment variables.
 */
@ConfigurationProperties(prefix = "app")
public record AppProperties(
        String aiServiceUrl,
        String aiServiceApiKey,
        String elasticsearchUrl,
        String elasticsearchIndex,
        String adminEmail,
        String adminPassword,
        boolean registrationEnabled,
        List<String> corsAllowedOrigins
) {
    public List<String> corsAllowedOrigins() {
        if (corsAllowedOrigins == null || corsAllowedOrigins.isEmpty()) {
            return List.of("http://localhost:5173", "http://127.0.0.1:5173");
        }
        return corsAllowedOrigins.stream()
                .map(String::trim)
                .filter(origin -> !origin.isBlank())
                .toList();
    }
}
