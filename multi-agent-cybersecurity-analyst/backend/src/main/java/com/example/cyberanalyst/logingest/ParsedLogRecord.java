package com.example.cyberanalyst.logingest;

import java.time.Instant;

public record ParsedLogRecord(
        String source,
        LogFormat format,
        String rawPayload,
        String normalizedPayload,
        Instant eventTime
) {
}
