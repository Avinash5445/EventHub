package com.eventhub.service;

import com.eventhub.dto.EventRequest;
import com.eventhub.dto.EventResponse;
import com.eventhub.entity.Event;
import com.eventhub.entity.EventStatus;
import com.eventhub.entity.Organization;
import com.eventhub.exception.BadRequestException;
import com.eventhub.exception.ResourceNotFoundException;
import com.eventhub.repository.EventRepository;
import com.eventhub.repository.OrganizationRepository;
import com.eventhub.security.SecurityUtils;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.security.SecureRandom;
import java.text.Normalizer;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Locale;

@Service
public class EventService {

    private static final SecureRandom RANDOM = new SecureRandom();
    private static final String SLUG_ALPHABET = "abcdefghijklmnopqrstuvwxyz0123456789";

    private final EventRepository eventRepository;
    private final OrganizationRepository organizationRepository;
    private final FileStorageService fileStorageService;

    public EventService(EventRepository eventRepository,
                        OrganizationRepository organizationRepository,
                        FileStorageService fileStorageService) {
        this.eventRepository = eventRepository;
        this.organizationRepository = organizationRepository;
        this.fileStorageService = fileStorageService;
    }

    @Transactional
    public EventResponse create(EventRequest request) {
        // The owner is ALWAYS the organization in the JWT, never a client-supplied value.
        Long organizationId = SecurityUtils.currentOrganizationId();
        Organization organization = organizationRepository.findById(organizationId)
                .orElseThrow(() -> new ResourceNotFoundException("Organization not found"));

        LocalDateTime start = request.getStartDateTime();
        LocalDateTime end = request.getEndDateTime();
        if (!end.isAfter(start)) {
            throw new BadRequestException("End date and time must be after the start date and time");
        }

        String bannerUrl = null;
        String logoUrl = null;
        try {
            if (hasFile(request.getBanner())) {
                bannerUrl = fileStorageService.storeImage(request.getBanner(), "event-banners");
            }
            if (hasFile(request.getLogo())) {
                logoUrl = fileStorageService.storeImage(request.getLogo(), "event-logos");
            }

            Event event = new Event();
            event.setOrganization(organization);
            event.setTitle(request.getTitle().trim());
            event.setSlug(generateUniqueSlug(request.getTitle()));
            event.setDescription(request.getDescription().trim());
            event.setVenue(request.getVenue().trim());
            event.setStartDateTime(start);
            event.setEndDateTime(end);
            event.setStatus(EventStatus.DRAFT);
            event.setBannerUrl(bannerUrl);
            event.setLogoUrl(logoUrl);

            return EventResponse.from(eventRepository.saveAndFlush(event));
        } catch (RuntimeException ex) {
            fileStorageService.deleteQuietly(bannerUrl);
            fileStorageService.deleteQuietly(logoUrl);
            throw ex;
        }
    }

    @Transactional(readOnly = true)
    public List<EventResponse> listMyEvents() {
        Long organizationId = SecurityUtils.currentOrganizationId();
        return eventRepository.findForOrganization(organizationId).stream()
                .map(EventResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public EventResponse getMyEvent(Long id) {
        return EventResponse.from(findOwnedEvent(id));
    }

    /**
     * Reusable ownership guard for every later module (landing page, tickets, participants...).
     * Returns 404 (not 403) when the event belongs to someone else, so IDs cannot be probed.
     */
    @Transactional(readOnly = true)
    public Event findOwnedEvent(Long id) {
        Long organizationId = SecurityUtils.currentOrganizationId();
        return eventRepository.findOwned(id, organizationId)
                .orElseThrow(() -> new ResourceNotFoundException("Event not found"));
    }

    private boolean hasFile(MultipartFile file) {
        return file != null && !file.isEmpty();
    }

    private String generateUniqueSlug(String title) {
        String base = Normalizer.normalize(title, Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "")
                .toLowerCase(Locale.ROOT)
                .replaceAll("[^a-z0-9]+", "-")
                .replaceAll("^-+|-+$", "");
        if (base.length() > 60) {
            base = base.substring(0, 60).replaceAll("-+$", "");
        }
        if (base.isEmpty()) {
            base = "event";
        }

        for (int attempt = 0; attempt < 10; attempt++) {
            String candidate = base + "-" + randomSuffix(6);
            if (!eventRepository.existsBySlug(candidate)) {
                return candidate;
            }
        }
        throw new IllegalStateException("Could not generate a unique event slug");
    }

    private String randomSuffix(int length) {
        StringBuilder sb = new StringBuilder(length);
        for (int i = 0; i < length; i++) {
            sb.append(SLUG_ALPHABET.charAt(RANDOM.nextInt(SLUG_ALPHABET.length())));
        }
        return sb.toString();
    }
}
