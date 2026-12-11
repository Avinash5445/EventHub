package com.eventhub.service;

import com.eventhub.dto.PublicRegistrationRequest;
import com.eventhub.dto.RegistrationConfirmationResponse;
import com.eventhub.dto.RegistrationFormConfig;
import com.eventhub.entity.Event;
import com.eventhub.entity.EventStatus;
import com.eventhub.entity.Registration;
import com.eventhub.entity.TicketCategory;
import com.eventhub.exception.BadRequestException;
import com.eventhub.exception.ConflictException;
import com.eventhub.exception.FieldValidationException;
import com.eventhub.exception.ResourceNotFoundException;
import com.eventhub.repository.EventRepository;
import com.eventhub.repository.RegistrationRepository;
import com.eventhub.repository.TicketCategoryRepository;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.Locale;
import java.util.Map;
import java.util.regex.Pattern;

@Service
public class RegistrationService {

    private static final SecureRandom RANDOM = new SecureRandom();
    // No I, O, 0 or 1, so codes are easy to read out loud and type.
    private static final String CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    private static final Pattern EMAIL = Pattern.compile("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$");

    private final EventRepository eventRepository;
    private final TicketCategoryRepository ticketCategoryRepository;
    private final RegistrationRepository registrationRepository;
    private final RegistrationFormService registrationFormService;
    private final RegistrationAnswerValidator answerValidator;
    private final ObjectMapper objectMapper;
    private final ApplicationEventPublisher eventPublisher;

    public RegistrationService(EventRepository eventRepository,
                               TicketCategoryRepository ticketCategoryRepository,
                               RegistrationRepository registrationRepository,
                               RegistrationFormService registrationFormService,
                               RegistrationAnswerValidator answerValidator,
                               ObjectMapper objectMapper,
                               ApplicationEventPublisher eventPublisher) {
        this.eventRepository = eventRepository;
        this.ticketCategoryRepository = ticketCategoryRepository;
        this.registrationRepository = registrationRepository;
        this.registrationFormService = registrationFormService;
        this.answerValidator = answerValidator;
        this.objectMapper = objectMapper;
        this.eventPublisher = eventPublisher;
    }

    /**
     * Books one seat and creates the registration atomically. If anything after the seat
     * reservation fails, the whole transaction rolls back and the seat is released.
     */
    @Transactional
    public RegistrationConfirmationResponse register(String slug, PublicRegistrationRequest request) {
        Event event = eventRepository.findBySlug(slug)
                .filter(found -> found.getStatus() != EventStatus.DRAFT)
                .orElseThrow(() -> new ResourceNotFoundException("Event not found"));

        if (event.getStatus() != EventStatus.PUBLISHED) {
            throw new BadRequestException("Registration is closed for this event");
        }

        // The ticket must belong to THIS event: an id from another event is rejected.
        TicketCategory ticket = ticketCategoryRepository.findInEvent(request.ticketCategoryId(), event.getId())
                .orElseThrow(() -> new FieldValidationException(
                        Map.of("ticketCategoryId", "Please choose a valid ticket category")));

        LocalDateTime now = LocalDateTime.now();
        if (now.isBefore(ticket.getRegistrationStart())) {
            throw new BadRequestException("Registration for this ticket has not opened yet");
        }
        if (now.isAfter(ticket.getRegistrationEnd())) {
            throw new BadRequestException("Registration for this ticket has closed");
        }

        Map<String, String> errors = new LinkedHashMap<>();
        String fullName = request.fullName().trim();
        if (fullName.isEmpty()) {
            errors.put("fullName", "Full name is required");
        }
        String email = request.email().trim().toLowerCase(Locale.ROOT);
        if (!EMAIL.matcher(email).matches()) {
            errors.put("email", "Enter a valid email address");
        }

        RegistrationFormConfig form = registrationFormService.resolveConfig(event);
        Map<String, JsonNode> submitted = request.answers() == null ? Map.of() : request.answers();
        Map<String, Object> answers = answerValidator.validate(form, submitted, errors);
        if (!errors.isEmpty()) {
            throw new FieldValidationException(errors);
        }

        if (registrationRepository.countByEventAndEmail(event.getId(), email) > 0) {
            throw new ConflictException("This email is already registered for this event");
        }

        // Atomic "take one seat if any are left": a single conditional UPDATE, so two people
        // can never both grab the last seat.
        if (ticketCategoryRepository.reserveSeat(ticket.getId()) == 0) {
            throw new ConflictException("Sorry, this ticket category is sold out");
        }

        Registration registration = new Registration();
        registration.setEvent(event);
        registration.setTicketCategory(ticket);
        registration.setRegistrationCode(generateUniqueCode());
        registration.setFullName(fullName);
        registration.setEmail(email);
        registration.setAnswersJson(serialize(answers));
        registration.setConfirmationEmailSent(false);
        Registration saved = registrationRepository.saveAndFlush(registration);

        // Delivered only AFTER the transaction commits (see RegistrationEmailService).
        eventPublisher.publishEvent(new RegistrationConfirmedEvent(
                saved.getId(),
                saved.getRegistrationCode(),
                fullName,
                email,
                event.getTitle(),
                event.getSlug(),
                event.getVenue(),
                event.getStartDateTime(),
                event.getEndDateTime(),
                ticket.getName()
        ));

        return new RegistrationConfirmationResponse(
                saved.getRegistrationCode(),
                fullName,
                email,
                event.getTitle(),
                ticket.getName(),
                event.getVenue(),
                event.getStartDateTime(),
                event.getEndDateTime(),
                saved.getCreatedAt()
        );
    }

    private String generateUniqueCode() {
        for (int attempt = 0; attempt < 10; attempt++) {
            StringBuilder sb = new StringBuilder("EVT-");
            for (int i = 0; i < 8; i++) {
                sb.append(CODE_ALPHABET.charAt(RANDOM.nextInt(CODE_ALPHABET.length())));
            }
            String code = sb.toString();
            if (!registrationRepository.existsByRegistrationCode(code)) {
                return code;
            }
        }
        throw new IllegalStateException("Could not generate a unique registration code");
    }

    private String serialize(Map<String, Object> answers) {
        try {
            return objectMapper.writeValueAsString(answers);
        } catch (JsonProcessingException e) {
            throw new IllegalStateException("Could not serialize registration answers", e);
        }
    }
}