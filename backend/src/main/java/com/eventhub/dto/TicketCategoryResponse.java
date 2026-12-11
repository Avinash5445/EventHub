package com.eventhub.dto;

import com.eventhub.entity.TicketCategory;

import java.time.LocalDateTime;

public record TicketCategoryResponse(
        Long id,
        String name,
        String description,
        int capacity,
        int registeredCount,
        int seatsLeft,
        LocalDateTime registrationStart,
        LocalDateTime registrationEnd,
        TicketAvailability status
) {
    public static TicketCategoryResponse from(TicketCategory ticket, LocalDateTime now) {
        int seatsLeft = Math.max(0, ticket.getCapacity() - ticket.getRegisteredCount());

        TicketAvailability status;
        if (now.isAfter(ticket.getRegistrationEnd())) {
            status = TicketAvailability.CLOSED;
        } else if (now.isBefore(ticket.getRegistrationStart())) {
            status = TicketAvailability.UPCOMING;
        } else if (seatsLeft == 0) {
            status = TicketAvailability.SOLD_OUT;
        } else {
            status = TicketAvailability.OPEN;
        }

        return new TicketCategoryResponse(
                ticket.getId(),
                ticket.getName(),
                ticket.getDescription(),
                ticket.getCapacity(),
                ticket.getRegisteredCount(),
                seatsLeft,
                ticket.getRegistrationStart(),
                ticket.getRegistrationEnd(),
                status
        );
    }
}