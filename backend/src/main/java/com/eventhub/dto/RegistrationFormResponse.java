package com.eventhub.dto;

import java.time.Instant;

public record RegistrationFormResponse(
        Long eventId,
        RegistrationFormConfig config,
        Instant updatedAt
) {
}