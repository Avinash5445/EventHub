package com.eventhub.dto;

public record DashboardStatsResponse(
        long totalEvents,
        long draftEvents,
        long publishedEvents,
        long closedEvents,
        long upcomingEvents,
        long totalRegistrations
) {
}