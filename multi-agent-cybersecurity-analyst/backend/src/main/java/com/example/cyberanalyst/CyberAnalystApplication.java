package com.example.cyberanalyst;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableAsync;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;

/**
 * Spring Boot entry point for the cybersecurity analyst backend.
 */
@EnableAsync
@EnableMethodSecurity
@SpringBootApplication
public class CyberAnalystApplication {

    public static void main(String[] args) {
        SpringApplication.run(CyberAnalystApplication.class, args);
    }
}
