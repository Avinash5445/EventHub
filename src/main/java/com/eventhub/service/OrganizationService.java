package com.eventhub.service;

import com.eventhub.dto.OrganizationResponse;
import com.eventhub.exception.ResourceNotFoundException;
import com.eventhub.repository.OrganizationRepository;
import com.eventhub.security.SecurityUtils;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class OrganizationService {

    private final OrganizationRepository organizationRepository;

    public OrganizationService(OrganizationRepository organizationRepository) {
        this.organizationRepository = organizationRepository;
    }

    @Transactional(readOnly = true)
    public OrganizationResponse getCurrentOrganization() {
        Long organizationId = SecurityUtils.currentOrganizationId();
        return organizationRepository.findById(organizationId)
                .map(OrganizationResponse::from)
                .orElseThrow(() -> new ResourceNotFoundException("Organization not found"));
    }
}
