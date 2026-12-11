package com.eventhub.service;

import com.eventhub.dto.TicketCategoryRequest;
import com.eventhub.dto.TicketCategoryResponse;
import com.eventhub.entity.Event;
import com.eventhub.entity.TicketCategory;
import com.eventhub.exception.BadRequestException;
import com.eventhub.exception.ConflictException;
import com.eventhub.exception.ResourceNotFoundException;
import com.eventhub.repository.TicketCategoryRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class TicketCategoryService {

    private static final int MAX_CATEGORIES_PER_EVENT = 10;

    private final EventService eventService;
    private final TicketCategoryRepository ticketCategoryRepository;

    public TicketCategoryService(EventService eventService,
                                 TicketCategoryRepository ticketCategoryRepository) {
        this.eventService = eventService;
        this.ticketCategoryRepository = ticketCategoryRepository;
    }

    @Transactional(readOnly = true)
    public List<TicketCategoryResponse> list(Long eventId) {
        Event event = eventService.findOwnedEvent(eventId);
        LocalDateTime now = LocalDateTime.now();
        return ticketCategoryRepository.findForEvent(event.getId()).stream()
                .map(ticket -> TicketCategoryResponse.from(ticket, now))
                .toList();
    }

    @Transactional
    public TicketCategoryResponse create(Long eventId, TicketCategoryRequest request) {
        Event event = eventService.findOwnedEvent(eventId);

        if (ticketCategoryRepository.countForEvent(event.getId()) >= MAX_CATEGORIES_PER_EVENT) {
            throw new BadRequestException(
                    "An event can have at most " + MAX_CATEGORIES_PER_EVENT + " ticket categories");
        }

        String name = request.name().trim();
        validateWindow(event, request);
        if (ticketCategoryRepository.countByNameInEvent(event.getId(), name) > 0) {
            throw new ConflictException("A ticket category named \"" + name + "\" already exists for this event");
        }

        TicketCategory ticket = new TicketCategory();
        ticket.setEvent(event);
        apply(ticket, name, request);
        ticket.setRegisteredCount(0);

        TicketCategory saved = ticketCategoryRepository.saveAndFlush(ticket);
        return TicketCategoryResponse.from(saved, LocalDateTime.now());
    }

    @Transactional
    public TicketCategoryResponse update(Long eventId, Long categoryId, TicketCategoryRequest request) {
        Event event = eventService.findOwnedEvent(eventId);
        TicketCategory ticket = findInEvent(categoryId, event);

        String name = request.name().trim();
        validateWindow(event, request);

        if (request.capacity() < ticket.getRegisteredCount()) {
            throw new BadRequestException("Capacity cannot be lower than the "
                    + ticket.getRegisteredCount() + " seats already booked");
        }
        if (ticketCategoryRepository.countByNameInEventExcluding(event.getId(), name, ticket.getId()) > 0) {
            throw new ConflictException("A ticket category named \"" + name + "\" already exists for this event");
        }

        apply(ticket, name, request);
        TicketCategory saved = ticketCategoryRepository.saveAndFlush(ticket);
        return TicketCategoryResponse.from(saved, LocalDateTime.now());
    }

    @Transactional
    public void delete(Long eventId, Long categoryId) {
        Event event = eventService.findOwnedEvent(eventId);
        TicketCategory ticket = findInEvent(categoryId, event);

        if (ticket.getRegisteredCount() > 0) {
            throw new ConflictException("This ticket category already has registrations and cannot be deleted");
        }
        ticketCategoryRepository.delete(ticket);
    }

    private TicketCategory findInEvent(Long categoryId, Event event) {
        return ticketCategoryRepository.findInEvent(categoryId, event.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Ticket category not found"));
    }

    private void validateWindow(Event event, TicketCategoryRequest request) {
        if (!request.registrationEnd().isAfter(request.registrationStart())) {
            throw new BadRequestException("Registration end must be after registration start");
        }
        if (request.registrationEnd().isAfter(event.getEndDateTime())) {
            throw new BadRequestException("Registration must close before the event ends");
        }
    }

    private void apply(TicketCategory ticket, String name, TicketCategoryRequest request) {
        String description = request.description() == null ? "" : request.description().trim();
        ticket.setName(name);
        ticket.setDescription(description.isEmpty() ? null : description);
        ticket.setCapacity(request.capacity());
        ticket.setRegistrationStart(request.registrationStart());
        ticket.setRegistrationEnd(request.registrationEnd());
    }
}