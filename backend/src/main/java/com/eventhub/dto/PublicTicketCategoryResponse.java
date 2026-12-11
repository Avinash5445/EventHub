package com.eventhub.dto;

import com.eventhub.entity.TicketCategory;

import java.time.LocalDateTime;

/** What visitors may see about a ticket category (no internal booking counts). */
public record PublicTicketCategoryResponse(
        Long id,
        String name,
        String description,
        int seatsLeft,
        LocalDateTime registrationStart,
        LocalDateTime registrationEnd,
        TicketAvailability status
) {
    public static PublicTicketCategoryResponse from(TicketCategory ticket, LocalDateTime now) {
        TicketCategoryResponse full = TicketCategoryResponse.from(ticket, now);
        return new PublicTicketCategoryResponse(
                full.id(),
                full.name(),
                full.description(),
                full.seatsLeft(),
                full.registrationStart(),
                full.registrationEnd(),
                full.status()
        );
    }
}