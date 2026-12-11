package com.eventhub.service;

import com.eventhub.dto.EventResponse;
import com.eventhub.dto.FontFamily;
import com.eventhub.dto.ImageUploadResponse;
import com.eventhub.dto.LandingPageConfig;
import com.eventhub.dto.LandingPageResponse;
import com.eventhub.dto.SectionConfig;
import com.eventhub.dto.SectionType;
import com.eventhub.dto.ThemeConfig;
import com.eventhub.entity.Event;
import com.eventhub.entity.LandingPage;
import com.eventhub.exception.BadRequestException;
import com.eventhub.repository.LandingPageRepository;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.List;
import java.util.Optional;

@Service
public class LandingPageService {

    // Keeps the config safely inside a TEXT column (64KB) on every database.
    private static final int MAX_CONFIG_BYTES = 60_000;

    private final EventService eventService;
    private final LandingPageRepository landingPageRepository;
    private final LandingPageValidator validator;
    private final FileStorageService fileStorageService;
    private final ObjectMapper objectMapper;

    public LandingPageService(EventService eventService,
                              LandingPageRepository landingPageRepository,
                              LandingPageValidator validator,
                              FileStorageService fileStorageService,
                              ObjectMapper objectMapper) {
        this.eventService = eventService;
        this.landingPageRepository = landingPageRepository;
        this.validator = validator;
        this.fileStorageService = fileStorageService;
        this.objectMapper = objectMapper;
    }

    @Transactional(readOnly = true)
    public LandingPageResponse get(Long eventId) {
        Event event = eventService.findOwnedEvent(eventId);
        Optional<LandingPage> stored = landingPageRepository.findForEvent(event.getId());

        LandingPageConfig config;
        Instant updatedAt = null;
        if (stored.isPresent()) {
            config = parse(stored.get().getConfigJson());
            updatedAt = stored.get().getUpdatedAt();
        } else {
            config = defaultConfig(event);
        }
        return new LandingPageResponse(event.getId(), EventResponse.from(event), config, updatedAt);
    }

    /**
     * The saved landing page for an event, or the starter page if none was saved yet.
     * No ownership check: callers (the public page service) must already have decided
     * that this event may be shown.
     */
    @Transactional(readOnly = true)
    public LandingPageConfig resolveConfig(Event event) {
        return landingPageRepository.findForEvent(event.getId())
                .map(page -> parse(page.getConfigJson()))
                .orElseGet(() -> defaultConfig(event));
    }

    @Transactional
    public LandingPageResponse save(Long eventId, LandingPageConfig config) {
        Event event = eventService.findOwnedEvent(eventId);

        validator.validate(config);
        String json = serialize(config);
        if (json.getBytes(StandardCharsets.UTF_8).length > MAX_CONFIG_BYTES) {
            throw new BadRequestException("Landing page content is too large. Please shorten some sections.");
        }

        LandingPage landingPage = landingPageRepository.findForEvent(event.getId()).orElseGet(() -> {
            LandingPage created = new LandingPage();
            created.setEvent(event);
            return created;
        });
        landingPage.setConfigJson(json);
        landingPage.setUpdatedAt(Instant.now());
        LandingPage saved = landingPageRepository.saveAndFlush(landingPage);

        return new LandingPageResponse(event.getId(), EventResponse.from(event), parse(json), saved.getUpdatedAt());
    }

    public ImageUploadResponse uploadImage(Long eventId, MultipartFile file) {
        Event event = eventService.findOwnedEvent(eventId);
        // One folder per event, so deleting the event can remove all of its images safely.
        String url = fileStorageService.storeImage(file, "event-pages/" + event.getId());
        return new ImageUploadResponse(url);
    }

    private LandingPageConfig defaultConfig(Event event) {
        ObjectNode about = objectMapper.createObjectNode();
        about.put("text", event.getDescription());
        about.put("imageUrl", "");

        ObjectNode venue = objectMapper.createObjectNode();
        venue.put("name", event.getVenue());
        venue.put("address", "");
        venue.put("mapUrl", "");
        venue.put("notes", "");

        List<SectionConfig> sections = List.of(
                new SectionConfig("about", SectionType.ABOUT, true, "About the event", about),
                new SectionConfig("venue", SectionType.VENUE, true, "Venue", venue)
        );

        return new LandingPageConfig(
                new ThemeConfig("#4f46e5", "#ffffff", "#0f172a", FontFamily.SANS),
                "",
                "Register now",
                sections
        );
    }

    private String serialize(LandingPageConfig config) {
        try {
            return objectMapper.writeValueAsString(config);
        } catch (JsonProcessingException e) {
            throw new IllegalStateException("Could not serialize landing page configuration", e);
        }
    }

    private LandingPageConfig parse(String json) {
        try {
            return objectMapper.readValue(json, LandingPageConfig.class);
        } catch (JsonProcessingException e) {
            throw new IllegalStateException("Stored landing page configuration is corrupted", e);
        }
    }
}