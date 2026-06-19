package com.example.cyberanalyst.incident;

import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/incidents")
@Tag(name = "Incidents")
@SecurityRequirement(name = "bearerAuth")
public class IncidentController {
    private final IncidentService incidentService;

    public IncidentController(IncidentService incidentService) {
        this.incidentService = incidentService;
    }

    @GetMapping
    public List<IncidentDtos.IncidentResponse> list() {
        return incidentService.list();
    }

    @GetMapping("/{id}")
    public IncidentDtos.IncidentResponse get(@PathVariable UUID id) {
        return incidentService.get(id);
    }

    @GetMapping("/stats")
    public IncidentDtos.IncidentStatsResponse stats() {
        return incidentService.stats();
    }
}
