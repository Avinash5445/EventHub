package com.eventhub.service;

import com.eventhub.dto.EventResponse;
import com.eventhub.dto.PublicEventResponse;
import com.eventhub.dto.PublicTicketCategoryResponse;
import com.eventhub.entity.Event;
import com.eventhub.entity.EventStatus;
import com.eventhub.exception.ResourceNotFoundException;
import com.eventhub.repository.EventRepository;
import com.eventhub.repository.TicketCategoryRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class PublicEventService {

    private final EventRepository eventRepository;
    private final TicketCategoryRepository ticketCategoryRepository;
    private final LandingPageService landingPageService;
    private final RegistrationFormService registrationFormService;

    public PublicEventService(EventRepository eventRepository,
                              TicketCategoryRepository ticketCategoryRepository,
                              LandingPageService landingPageService,
                              RegistrationFormService registrationFormService) {
        this.eventRepository = eventRepository;
        this.ticketCategoryRepository = ticketCategoryRepository;
        this.landingPageService = landingPageService;
        this.registrationFormService = registrationFormService;
    }

    @Transactional(readOnly = true)
    public PublicEventResponse getBySlug(String slug) {
        // Draft events are invisible to the public: they look exactly like a missing page.
        Event event = eventRepository.findBySlug(slug)
                .filter(found -> found.getStatus() != EventStatus.DRAFT)
                .orElseThrow(() -> new ResourceNotFoundException("Event not found"));

        LocalDateTime now = LocalDateTime.now();
        List<PublicTicketCategoryResponse> tickets = ticketCategoryRepository.findForEvent(event.getId()).stream()
                .map(ticket -> PublicTicketCategoryResponse.from(ticket, now))
                .toList();

        return new PublicEventResponse(
                EventResponse.from(event),
                landingPageService.resolveConfig(event),
                registrationFormService.resolveConfig(event).fields(),
                tickets,
                event.getStatus() == EventStatus.PUBLISHED
        );
    }
}