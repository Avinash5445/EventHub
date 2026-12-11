package com.eventhub.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.List;

public record RegistrationFormConfig(
        @NotNull(message = "Fields are required")
        @Size(max = 30, message = "A form can have at most 30 custom fields")
        List<@Valid FormFieldConfig> fields
) {
}