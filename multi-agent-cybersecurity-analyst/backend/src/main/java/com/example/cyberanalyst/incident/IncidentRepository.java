package com.example.cyberanalyst.incident;

import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface IncidentRepository extends JpaRepository<Incident, UUID> {
    List<Incident> findAllByOrderByCreatedAtDesc();

    long countBySeverity(Severity severity);

    default List<Incident> findRecent() {
        return findAll(Sort.by(Sort.Direction.DESC, "createdAt"));
    }
}
