package com.eventhub.dto;

import java.util.List;

public record ParticipantsResponse(
        long total,
        boolean truncated,
        List<FormFieldConfig> formFields,
        List<TicketCategoryResponse> ticketCategories,
        List<ParticipantResponse> participants
) {
}