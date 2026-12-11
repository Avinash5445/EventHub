package com.eventhub.dto;

import com.fasterxml.jackson.databind.JsonNode;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.util.Map;

public record PublicRegistrationRequest(
        @NotNull(message = "Please choose a ticket category")
        Long ticketCategoryId,

        @NotBlank(message = "Full name is required")
        @Size(max = 150, message = "Full name must be at most 150 characters")
        String fullName,

        @NotBlank(message = "Email is required")
        @Size(max = 190, message = "Email must be at most 190 characters")
        @Pattern(regexp = "^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$", message = "Enter a valid email address")
        String email,

        // Answers to the custom questions, keyed by field id: a string, or a list of strings for checkboxes.
        Map<String, JsonNode> answers
) {
}