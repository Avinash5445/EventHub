package com.eventhub.controller;

import com.eventhub.dto.OrganizationResponse;
import com.eventhub.service.OrganizationService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/organizations")
public class OrganizationController {

    private final OrganizationService organizationService;

    public OrganizationController(OrganizationService organizationService) {
        this.organizationService = organizationService;
    }

    // The organization is resolved from the JWT, never from a client-supplied ID.
    @GetMapping("/me")
    public ResponseEntity<OrganizationResponse> me() {
        return ResponseEntity.ok(organizationService.getCurrentOrganization());
    }
}
