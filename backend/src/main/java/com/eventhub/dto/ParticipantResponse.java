package com.eventhub.dto;

import java.time.Instant;
import java.util.Map;

public record ParticipantResponse(
        Long id,
        String registrationCode,
        String fullName,
        String email,
        Long ticketCategoryId,
        String ticketCategoryName,
        // Answers to the custom questions, keyed by field id (String, or list of Strings for checkboxes).
        Map<String, Object> answers,
        Instant registeredAt,
        boolean confirmationEmailSent
) {
}
