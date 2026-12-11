package com.eventhub.service;

import com.eventhub.dto.ParticipantResponse;
import com.eventhub.dto.ParticipantsResponse;
import com.eventhub.dto.TicketCategoryResponse;
import com.eventhub.entity.Event;
import com.eventhub.entity.Registration;
import com.eventhub.repository.RegistrationRepository;
import com.eventhub.repository.TicketCategoryRepository;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@Service
public class ParticipantService {

    // Hard cap on rows returned in one call. The response says when it was truncated.
    private static final int MAX_ROWS = 10_000;

    private final EventService eventService;
    private final RegistrationRepository registrationRepository;
    private final TicketCategoryRepository ticketCategoryRepository;
    private final RegistrationFormService registrationFormService;
    private final ObjectMapper objectMapper;

    public ParticipantService(EventService eventService,
                              RegistrationRepository registrationRepository,
                              TicketCategoryRepository ticketCategoryRepository,
                              RegistrationFormService registrationFormService,
                              ObjectMapper objectMapper) {
        this.eventService = eventService;
        this.registrationRepository = registrationRepository;
        this.ticketCategoryRepository = ticketCategoryRepository;
        this.registrationFormService = registrationFormService;
        this.objectMapper = objectMapper;
    }

    @Transactional(readOnly = true)
    public ParticipantsResponse list(Long eventId) {
        // Ownership guard: only the organization that owns the event can see its participants.
        Event event = eventService.findOwnedEvent(eventId);

        long total = registrationRepository.countForEvent(event.getId());
        List<Registration> rows = registrationRepository.findForEvent(event.getId(), PageRequest.of(0, MAX_ROWS));

        List<ParticipantResponse> participants = rows.stream()
                .map(registration -> new ParticipantResponse(
                        registration.getId(),
                        registration.getRegistrationCode(),
                        registration.getFullName(),
                        registration.getEmail(),
                        registration.getTicketCategory().getId(),
                        registration.getTicketCategory().getName(),
                        parseAnswers(registration.getAnswersJson()),
                        registration.getCreatedAt(),
                        registration.isConfirmationEmailSent()))
                .toList();

        LocalDateTime now = LocalDateTime.now();
        List<TicketCategoryResponse> tickets = ticketCategoryRepository.findForEvent(event.getId()).stream()
                .map(ticket -> TicketCategoryResponse.from(ticket, now))
                .toList();

        return new ParticipantsResponse(
                total,
                total > participants.size(),
                registrationFormService.resolveConfig(event).fields(),
                tickets,
                participants
        );
    }

    private Map<String, Object> parseAnswers(String json) {
        try {
            return objectMapper.readValue(json, new TypeReference<Map<String, Object>>() { });
        } catch (JsonProcessingException e) {
            return Map.of();
        }
    }
}