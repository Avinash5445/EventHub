package com.eventhub.exception;

import java.util.Map;

/**
 * Carries per-field error messages (keys such as "fullName", "email", "answers.<fieldId>")
 * so the public registration form can highlight the exact inputs that need fixing.
 */
public class FieldValidationException extends RuntimeException {

    private final Map<String, String> errors;

    public FieldValidationException(Map<String, String> errors) {
        super("Please correct the highlighted fields");
        this.errors = errors;
    }

    public Map<String, String> getErrors() {
        return errors;
    }
}