package com.eventhub.dto;

import java.util.List;

public record PublicEventResponse(
        EventResponse event,
        LandingPageConfig landingPage,
        List<FormFieldConfig> formFields,
        List<PublicTicketCategoryResponse> ticketCategories,
        boolean registrationOpen
) {
}