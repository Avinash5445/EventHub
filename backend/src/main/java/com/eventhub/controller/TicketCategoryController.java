package com.eventhub.controller;

import com.eventhub.dto.TicketCategoryRequest;
import com.eventhub.dto.TicketCategoryResponse;
import com.eventhub.service.TicketCategoryService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/events/{eventId}/ticket-categories")
public class TicketCategoryController {

    private final TicketCategoryService ticketCategoryService;

    public TicketCategoryController(TicketCategoryService ticketCategoryService) {
        this.ticketCategoryService = ticketCategoryService;
    }

    @GetMapping
    public ResponseEntity<List<TicketCategoryResponse>> list(@PathVariable Long eventId) {
        return ResponseEntity.ok(ticketCategoryService.list(eventId));
    }

    @PostMapping
    public ResponseEntity<TicketCategoryResponse> create(@PathVariable Long eventId,
                                                         @Valid @RequestBody TicketCategoryRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(ticketCategoryService.create(eventId, request));
    }

    @PutMapping("/{categoryId}")
    public ResponseEntity<TicketCategoryResponse> update(@PathVariable Long eventId,
                                                         @PathVariable Long categoryId,
                                                         @Valid @RequestBody TicketCategoryRequest request) {
        return ResponseEntity.ok(ticketCategoryService.update(eventId, categoryId, request));
    }

    @DeleteMapping("/{categoryId}")
    public ResponseEntity<Void> delete(@PathVariable Long eventId, @PathVariable Long categoryId) {
        ticketCategoryService.delete(eventId, categoryId);
        return ResponseEntity.noContent().build();
    }
}