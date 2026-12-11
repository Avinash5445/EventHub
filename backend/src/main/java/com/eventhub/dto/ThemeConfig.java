package com.eventhub.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

public record ThemeConfig(
        @NotBlank(message = "Primary color is required")
        @Pattern(regexp = "^#[0-9a-fA-F]{6}$", message = "Primary color must be a hex color like #4f46e5")
        String primaryColor,

        @NotBlank(message = "Background color is required")
        @Pattern(regexp = "^#[0-9a-fA-F]{6}$", message = "Background color must be a hex color like #ffffff")
        String backgroundColor,

        @NotBlank(message = "Text color is required")
        @Pattern(regexp = "^#[0-9a-fA-F]{6}$", message = "Text color must be a hex color like #0f172a")
        String textColor,

        @NotNull(message = "Font is required")
        FontFamily fontFamily
) {
}
