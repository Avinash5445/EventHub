package com.eventhub.dto;

import com.eventhub.entity.Organization;

import java.time.Instant;

public record OrganizationResponse(
        Long id,
        String name,
        String email,
        String phone,
        String description,
        String logoUrl,
        Instant createdAt
) {
    public static OrganizationResponse from(Organization org) {
        return new OrganizationResponse(
                org.getId(),
                org.getName(),
                org.getEmail(),
                org.getPhone(),
                org.getDescription(),
                org.getLogoUrl(),
                org.getCreatedAt()
        );
    }
}