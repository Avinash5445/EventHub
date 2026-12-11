package com.eventhub.dto;

import java.time.Instant;
import java.time.LocalDateTime;

public record RegistrationConfirmationResponse(
        String registrationCode,
        String fullName,
        String email,
        String eventTitle,
        String ticketCategoryName,
        String venue,
        LocalDateTime startDateTime,
        LocalDateTime endDateTime,
        Instant registeredAt
) {
}