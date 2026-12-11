package com.eventhub.service;

import com.eventhub.dto.FormFieldConfig;
import com.eventhub.dto.FormFieldType;
import com.eventhub.dto.RegistrationFormConfig;
import com.eventhub.dto.RegistrationFormResponse;
import com.eventhub.entity.Event;
import com.eventhub.entity.RegistrationForm;
import com.eventhub.exception.BadRequestException;
import com.eventhub.repository.RegistrationFormRepository;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.Set;

@Service
public class RegistrationFormService {

    private static final int MAX_CONFIG_BYTES = 60_000;

    private final EventService eventService;
    private final RegistrationFormRepository registrationFormRepository;
    private final ObjectMapper objectMapper;

    public RegistrationFormService(EventService eventService,
                                   RegistrationFormRepository registrationFormRepository,
                                   ObjectMapper objectMapper) {
        this.eventService = eventService;
        this.registrationFormRepository = registrationFormRepository;
        this.objectMapper = objectMapper;
    }

    @Transactional(readOnly = true)
    public RegistrationFormResponse get(Long eventId) {
        Event event = eventService.findOwnedEvent(eventId);
        Optional<RegistrationForm> stored = registrationFormRepository.findForEvent(event.getId());

        if (stored.isPresent()) {
            return new RegistrationFormResponse(
                    event.getId(), parse(stored.get().getConfigJson()), stored.get().getUpdatedAt());
        }
        return new RegistrationFormResponse(event.getId(), new RegistrationFormConfig(List.of()), null);
    }

    /**
     * The saved form definition for an event (empty if none). No ownership check: used by the
     * public registration flow, which has already verified the event is visible.
     */
    @Transactional(readOnly = true)
    public RegistrationFormConfig resolveConfig(Event event) {
        return registrationFormRepository.findForEvent(event.getId())
                .map(form -> parse(form.getConfigJson()))
                .orElseGet(() -> new RegistrationFormConfig(List.of()));
    }

    @Transactional
    public RegistrationFormResponse save(Long eventId, RegistrationFormConfig config) {
        Event event = eventService.findOwnedEvent(eventId);

        RegistrationFormConfig normalized = normalize(config);
        String json = serialize(normalized);
        if (json.getBytes(StandardCharsets.UTF_8).length > MAX_CONFIG_BYTES) {
            throw new BadRequestException("The registration form is too large. Please shorten some fields.");
        }

        RegistrationForm form = registrationFormRepository.findForEvent(event.getId()).orElseGet(() -> {
            RegistrationForm created = new RegistrationForm();
            created.setEvent(event);
            return created;
        });
        form.setConfigJson(json);
        form.setUpdatedAt(Instant.now());
        RegistrationForm saved = registrationFormRepository.saveAndFlush(form);

        return new RegistrationFormResponse(event.getId(), parse(json), saved.getUpdatedAt());
    }

    /**
     * Cross-field rules that annotations cannot express. Also returns a cleaned copy
     * (trimmed text, options only where they make sense, range only for numbers).
     */
    private RegistrationFormConfig normalize(RegistrationFormConfig config) {
        Set<String> ids = new HashSet<>();
        Set<String> labels = new HashSet<>();
        List<FormFieldConfig> cleaned = new ArrayList<>();

        for (FormFieldConfig field : config.fields()) {
            if (!ids.add(field.id())) {
                throw new BadRequestException("Duplicate field id: " + field.id());
            }

            String label = field.label().trim();
            if (label.isEmpty()) {
                throw new BadRequestException("Every field needs a label");
            }
            if (!labels.add(label.toLowerCase(Locale.ROOT))) {
                throw new BadRequestException("Two fields have the same label: \"" + label + "\"");
            }

            FormFieldType type = field.type();
            boolean hasOptions = type == FormFieldType.DROPDOWN
                    || type == FormFieldType.RADIO
                    || type == FormFieldType.CHECKBOX;
            boolean allowsPlaceholder = type == FormFieldType.TEXT
                    || type == FormFieldType.NUMBER
                    || type == FormFieldType.DROPDOWN;

            List<String> options = hasOptions ? cleanOptions(label, type, field.options()) : List.of();

            Double min = null;
            Double max = null;
            if (type == FormFieldType.NUMBER) {
                min = field.min();
                max = field.max();
                if (min != null && max != null && min > max) {
                    throw new BadRequestException("\"" + label + "\": minimum cannot be greater than maximum");
                }
            }

            String placeholder = null;
            if (allowsPlaceholder && field.placeholder() != null && !field.placeholder().trim().isEmpty()) {
                placeholder = field.placeholder().trim();
            }

            cleaned.add(new FormFieldConfig(
                    field.id(), type, label, field.required(), placeholder, options, min, max));
        }

        return new RegistrationFormConfig(cleaned);
    }

    private List<String> cleanOptions(String label, FormFieldType type, List<String> rawOptions) {
        List<String> options = new ArrayList<>();
        Set<String> seen = new HashSet<>();

        if (rawOptions != null) {
            for (String raw : rawOptions) {
                String option = raw == null ? "" : raw.trim();
                if (option.isEmpty()) {
                    throw new BadRequestException("\"" + label + "\": options cannot be empty");
                }
                if (!seen.add(option.toLowerCase(Locale.ROOT))) {
                    throw new BadRequestException("\"" + label + "\": duplicate option \"" + option + "\"");
                }
                options.add(option);
            }
        }

        int minimum = type == FormFieldType.CHECKBOX ? 1 : 2;
        if (options.size() < minimum) {
            throw new BadRequestException("\"" + label + "\" needs at least " + minimum
                    + (minimum == 1 ? " option" : " options"));
        }
        return options;
    }

    private String serialize(RegistrationFormConfig config) {
        try {
            return objectMapper.writeValueAsString(config);
        } catch (JsonProcessingException e) {
            throw new IllegalStateException("Could not serialize registration form", e);
        }
    }

    private RegistrationFormConfig parse(String json) {
        try {
            return objectMapper.readValue(json, RegistrationFormConfig.class);
        } catch (JsonProcessingException e) {
            throw new IllegalStateException("Stored registration form is corrupted", e);
        }
    }
}