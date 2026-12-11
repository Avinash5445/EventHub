package com.eventhub.dto;

import com.fasterxml.jackson.databind.JsonNode;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/**
 * One section of the landing page. The shape of "content" depends on "type" and is
 * validated field-by-field in LandingPageValidator.
 */
public record SectionConfig(
        @NotBlank(message = "Section id is required")
        @Size(max = 40, message = "Section id must be at most 40 characters")
        @Pattern(regexp = "^[A-Za-z0-9_-]+$", message = "Section id may contain only letters, digits, - and _")
        String id,

        @NotNull(message = "Section type is required")
        SectionType type,

        boolean enabled,

        @Size(max = 100, message = "Section title must be at most 100 characters")
        String title,

        @NotNull(message = "Section content is required")
        JsonNode content
) {
}
