package com.eventhub.controller;

import com.eventhub.dto.RegistrationFormConfig;
import com.eventhub.dto.RegistrationFormResponse;
import com.eventhub.service.RegistrationFormService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/events/{eventId}/registration-form")
public class RegistrationFormController {

    private final RegistrationFormService registrationFormService;

    public RegistrationFormController(RegistrationFormService registrationFormService) {
        this.registrationFormService = registrationFormService;
    }

    @GetMapping
    public ResponseEntity<RegistrationFormResponse> get(@PathVariable Long eventId) {
        return ResponseEntity.ok(registrationFormService.get(eventId));
    }

    @PutMapping
    public ResponseEntity<RegistrationFormResponse> save(@PathVariable Long eventId,
                                                         @Valid @RequestBody RegistrationFormConfig config) {
        return ResponseEntity.ok(registrationFormService.save(eventId, config));
    }
}