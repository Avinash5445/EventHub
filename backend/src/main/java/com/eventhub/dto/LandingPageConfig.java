package com.eventhub.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.List;

public record LandingPageConfig(
        @NotNull(message = "Theme is required")
        @Valid
        ThemeConfig theme,

        @Size(max = 200, message = "Tagline must be at most 200 characters")
        String tagline,

        @Size(max = 40, message = "Button label must be at most 40 characters")
        String ctaLabel,

        @NotNull(message = "Sections are required")
        @Size(max = 7, message = "A landing page can have at most 7 sections")
        List<@Valid SectionConfig> sections
) {
}
