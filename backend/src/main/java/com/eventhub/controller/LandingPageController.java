package com.eventhub.controller;

import com.eventhub.dto.ImageUploadResponse;
import com.eventhub.dto.LandingPageConfig;
import com.eventhub.dto.LandingPageResponse;
import com.eventhub.service.LandingPageService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/events/{eventId}/landing-page")
public class LandingPageController {

    private final LandingPageService landingPageService;

    public LandingPageController(LandingPageService landingPageService) {
        this.landingPageService = landingPageService;
    }

    @GetMapping
    public ResponseEntity<LandingPageResponse> get(@PathVariable Long eventId) {
        return ResponseEntity.ok(landingPageService.get(eventId));
    }

    @PutMapping
    public ResponseEntity<LandingPageResponse> save(@PathVariable Long eventId,
                                                    @Valid @RequestBody LandingPageConfig config) {
        return ResponseEntity.ok(landingPageService.save(eventId, config));
    }

    @PostMapping(value = "/images", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ImageUploadResponse> uploadImage(@PathVariable Long eventId,
                                                           @RequestParam("file") MultipartFile file) {
        return ResponseEntity.status(HttpStatus.CREATED).body(landingPageService.uploadImage(eventId, file));
    }
}