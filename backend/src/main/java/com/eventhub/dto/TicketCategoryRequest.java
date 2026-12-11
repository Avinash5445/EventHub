package com.eventhub.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDateTime;

/**
 * Deliberately has no eventId / organizationId: both come from the URL path (ownership-checked)
 * and the JWT.
 */
public record TicketCategoryRequest(
        @NotBlank(message = "Name is required")
        @Size(max = 100, message = "Name must be at most 100 characters")
        String name,

        @Size(max = 500, message = "Description must be at most 500 characters")
        String description,

        @NotNull(message = "Capacity is required")
        @Min(value = 1, message = "Capacity must be at least 1")
        @Max(value = 1000000, message = "Capacity must be at most 1,000,000")
        Integer capacity,

        @NotNull(message = "Registration start is required")
        LocalDateTime registrationStart,

        @NotNull(message = "Registration end is required")
        LocalDateTime registrationEnd
) {
}