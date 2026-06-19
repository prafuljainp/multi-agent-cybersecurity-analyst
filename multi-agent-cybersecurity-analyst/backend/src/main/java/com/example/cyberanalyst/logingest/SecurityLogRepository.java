package com.example.cyberanalyst.logingest;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface SecurityLogRepository extends JpaRepository<SecurityLog, UUID> {
    List<SecurityLog> findTop50ByOrderByCreatedAtDesc();
}
