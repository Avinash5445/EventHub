package com.eventhub.service;

import com.eventhub.dto.EventResponse;
import com.eventhub.entity.Event;
import com.eventhub.entity.EventStatus;
import com.eventhub.exception.BadRequestException;
import com.eventhub.repository.EventRepository;
import com.eventhub.repository.LandingPageRepository;
import com.eventhub.repository.RegistrationFormRepository;
import com.eventhub.repository.RegistrationRepository;
import com.eventhub.repository.TicketCategoryRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import java.time.LocalDateTime;
import java.util.Locale;

/**
 * Publish / unpublish / close / delete. Every method starts with the ownership guard,
 * so an organization can only ever touch its own events.
 */
@Service
public class EventLifecycleService {

    private final EventService eventService;
    private final EventRepository eventRepository;
    private final TicketCategoryRepository ticketCategoryRepository;
    private final RegistrationRepository registrationRepository;
    private final LandingPageRepository landingPageRepository;
    private final RegistrationFormRepository registrationFormRepository;
    private final FileStorageService fileStorageService;

    public EventLifecycleService(EventService eventService,
                                 EventRepository eventRepository,
                                 TicketCategoryRepository ticketCategoryRepository,
                                 RegistrationRepository registrationRepository,
                                 LandingPageRepository landingPageRepository,
                                 RegistrationFormRepository registrationFormRepository,
                                 FileStorageService fileStorageService) {
        this.eventService = eventService;
        this.eventRepository = eventRepository;
        this.ticketCategoryRepository = ticketCategoryRepository;
        this.registrationRepository = registrationRepository;
        this.landingPageRepository = landingPageRepository;
        this.registrationFormRepository = registrationFormRepository;
        this.fileStorageService = fileStorageService;
    }

    /**
     * Allowed transitions:
     * DRAFT -> PUBLISHED, CLOSED -> PUBLISHED (reopen), PUBLISHED -> CLOSED,
     * PUBLISHED -> DRAFT and CLOSED -> DRAFT (unpublish).
     */
    @Transactional
    public EventResponse updateStatus(Long eventId, EventStatus target) {
        Event event = eventService.findOwnedEvent(eventId);
        EventStatus current = event.getStatus();

        if (current == target) {
            throw new BadRequestException("The event is already " + label(current));
        }

        switch (target) {
            case PUBLISHED:
                if (ticketCategoryRepository.countForEvent(event.getId()) == 0) {
                    throw new BadRequestException("Add at least one ticket category before publishing");
                }
                if (event.getEndDateTime().isBefore(LocalDateTime.now())) {
                    throw new BadRequestException("This event has already ended, so it cannot be published");
                }
                break;
            case CLOSED:
                if (current != EventStatus.PUBLISHED) {
                    throw new BadRequestException("Only a published event can be closed");
                }
                break;
            case DRAFT:
                // PUBLISHED or CLOSED -> DRAFT is always allowed.
                break;
            default:
                throw new BadRequestException("Unsupported status change");
        }

        event.setStatus(target);
        Event saved = eventRepository.saveAndFlush(event);
        return EventResponse.from(saved);
    }

    /**
     * Permanently deletes the event and everything under it (registrations, ticket categories,
     * landing page, registration form). Uploaded files are removed only after the database
     * transaction has committed.
     */
    @Transactional
    public void delete(Long eventId) {
        Event event = eventService.findOwnedEvent(eventId);
        Long id = event.getId();
        String bannerUrl = event.getBannerUrl();
        String logoUrl = event.getLogoUrl();

        // Children first, because of the foreign keys.
        registrationRepository.deleteForEvent(id);
        ticketCategoryRepository.deleteForEvent(id);
        landingPageRepository.deleteForEvent(id);
        registrationFormRepository.deleteForEvent(id);
        eventRepository.delete(event);
        eventRepository.flush();

        Runnable cleanup = () -> {
            fileStorageService.deleteQuietly(bannerUrl);
            fileStorageService.deleteQuietly(logoUrl);
            fileStorageService.deleteDirectoryQuietly("event-pages/" + id);
        };

        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    cleanup.run();
                }
            });
        } else {
            cleanup.run();
        }
    }

    private String label(EventStatus status) {
        return status.name().toLowerCase(Locale.ROOT);
    }
}