package com.eventhub.dto;

import com.eventhub.entity.Event;
import com.eventhub.entity.EventStatus;

import java.time.Instant;
import java.time.LocalDateTime;

public record EventResponse(
        Long id,
        String title,
        String slug,
        String description,
        String venue,
        LocalDateTime startDateTime,
        LocalDateTime endDateTime,
        EventStatus status,
        String bannerUrl,
        String logoUrl,
        Instant createdAt
) {
    public static EventResponse from(Event event) {
        return new EventResponse(
                event.getId(),
                event.getTitle(),
                event.getSlug(),
                event.getDescription(),
                event.getVenue(),
                event.getStartDateTime(),
                event.getEndDateTime(),
                event.getStatus(),
                event.getBannerUrl(),
                event.getLogoUrl(),
                event.getCreatedAt()
        );
    }
}
