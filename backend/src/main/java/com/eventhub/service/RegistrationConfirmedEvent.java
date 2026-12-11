package com.eventhub.service;

import java.time.LocalDateTime;

/**
 * Immutable snapshot published inside the booking transaction. The email listener runs
 * after commit on another thread, so it must not touch lazy JPA entities.
 */
public record RegistrationConfirmedEvent(
        Long registrationId,
        String registrationCode,
        String fullName,
        String email,
        String eventTitle,
        String eventSlug,
        String venue,
        LocalDateTime startDateTime,
        LocalDateTime endDateTime,
        String ticketName
) {
}