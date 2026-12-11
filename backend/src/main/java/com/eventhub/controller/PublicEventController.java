package com.eventhub.controller;

import com.eventhub.dto.PublicEventResponse;
import com.eventhub.dto.PublicRegistrationRequest;
import com.eventhub.dto.RegistrationConfirmationResponse;
import com.eventhub.service.PublicEventService;
import com.eventhub.service.RegistrationService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Public (no login) endpoints. Permitted in SecurityConfig under /api/public/**. */
@RestController
@RequestMapping("/api/public/events")
public class PublicEventController {

    private final PublicEventService publicEventService;
    private final RegistrationService registrationService;

    public PublicEventController(PublicEventService publicEventService,
                                 RegistrationService registrationService) {
        this.publicEventService = publicEventService;
        this.registrationService = registrationService;
    }

    @GetMapping("/{slug}")
    public ResponseEntity<PublicEventResponse> get(@PathVariable String slug) {
        return ResponseEntity.ok(publicEventService.getBySlug(slug));
    }

    @PostMapping("/{slug}/registrations")
    public ResponseEntity<RegistrationConfirmationResponse> register(
            @PathVariable String slug,
            @Valid @RequestBody PublicRegistrationRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(registrationService.register(slug, request));
    }
}