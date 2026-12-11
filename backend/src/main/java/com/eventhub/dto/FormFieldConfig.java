package com.eventhub.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.util.List;

/**
 * One custom question on the registration form.
 * "id" is generated once by the builder and never changes, so submitted answers stay linked
 * to the right question even if the label is edited later.
 */
public record FormFieldConfig(
        @NotBlank(message = "Field id is required")
        @Size(max = 40, message = "Field id must be at most 40 characters")
        @Pattern(regexp = "^[A-Za-z0-9_-]+$", message = "Field id may contain only letters, digits, - and _")
        String id,

        @NotNull(message = "Field type is required")
        FormFieldType type,

        @NotBlank(message = "Field label is required")
        @Size(max = 100, message = "Field label must be at most 100 characters")
        String label,

        boolean required,

        @Size(max = 100, message = "Placeholder must be at most 100 characters")
        String placeholder,

        @Size(max = 30, message = "A field can have at most 30 options")
        List<@Size(max = 100, message = "Each option must be at most 100 characters") String> options,

        Double min,

        Double max
) {
}
