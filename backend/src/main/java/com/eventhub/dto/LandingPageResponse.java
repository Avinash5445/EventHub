package com.eventhub.dto;

import java.time.Instant;

public record LandingPageResponse(
        Long eventId,
        EventResponse event,
        LandingPageConfig config,
        Instant updatedAt
) {
}
