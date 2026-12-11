package com.eventhub.service;

import com.eventhub.dto.FormFieldConfig;
import com.eventhub.dto.FormFieldType;
import com.eventhub.dto.RegistrationFormConfig;
import com.fasterxml.jackson.databind.JsonNode;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * Server-side validation of a visitor's answers against the organizer's form definition.
 * Never trusts the browser: every type, option, range and required rule is re-checked here.
 */
@Component
public class RegistrationAnswerValidator {

    public static final String ANSWER_PREFIX = "answers.";

    private static final int TEXT_MAX = 500;
    private static final int NUMBER_MAX_LENGTH = 40;

    /**
     * Returns the cleaned answers (String, or List of String for checkboxes) and adds any
     * problems to {@code errors} under the key "answers.&lt;fieldId&gt;".
     */
    public Map<String, Object> validate(RegistrationFormConfig form,
                                        Map<String, JsonNode> answers,
                                        Map<String, String> errors) {
        Map<String, Object> normalized = new LinkedHashMap<>();
        Set<String> knownIds = new HashSet<>();

        for (FormFieldConfig field : form.fields()) {
            knownIds.add(field.id());
            String key = ANSWER_PREFIX + field.id();
            JsonNode node = answers.get(field.id());

            if (field.type() == FormFieldType.CHECKBOX) {
                validateCheckbox(field, key, node, errors, normalized);
            } else {
                validateSingle(field, key, node, errors, normalized);
            }
        }

        for (String id : answers.keySet()) {
            if (!knownIds.contains(id)) {
                errors.put(ANSWER_PREFIX + id, "Unknown question");
            }
        }
        return normalized;
    }

    private void validateSingle(FormFieldConfig field, String key, JsonNode node,
                                Map<String, String> errors, Map<String, Object> normalized) {
        String raw;
        if (node == null || node.isNull()) {
            raw = "";
        } else if (node.isTextual() || (node.isNumber() && field.type() == FormFieldType.NUMBER)) {
            raw = node.asText().trim();
        } else {
            errors.put(key, "Invalid answer");
            return;
        }

        if (raw.isEmpty()) {
            if (field.required()) {
                errors.put(key, field.label() + " is required");
            }
            return;
        }

        List<String> options = field.options() == null ? List.of() : field.options();

        switch (field.type()) {
            case TEXT:
                if (raw.length() > TEXT_MAX) {
                    errors.put(key, "Must be at most " + TEXT_MAX + " characters");
                    return;
                }
                break;
            case NUMBER:
                if (raw.length() > NUMBER_MAX_LENGTH) {
                    errors.put(key, "Enter a valid number");
                    return;
                }
                BigDecimal number;
                try {
                    number = new BigDecimal(raw);
                } catch (NumberFormatException e) {
                    errors.put(key, "Enter a valid number");
                    return;
                }
                double value = number.doubleValue();
                if (field.min() != null && value < field.min()) {
                    errors.put(key, "Must be at least " + plain(field.min()));
                    return;
                }
                if (field.max() != null && value > field.max()) {
                    errors.put(key, "Must be at most " + plain(field.max()));
                    return;
                }
                break;
            case DROPDOWN:
            case RADIO:
                if (!options.contains(raw)) {
                    errors.put(key, "Please choose a valid option");
                    return;
                }
                break;
            case DATE:
                try {
                    LocalDate.parse(raw);
                } catch (DateTimeParseException e) {
                    errors.put(key, "Enter a valid date");
                    return;
                }
                break;
            default:
                break;
        }
        normalized.put(field.id(), raw);
    }

    private void validateCheckbox(FormFieldConfig field, String key, JsonNode node,
                                  Map<String, String> errors, Map<String, Object> normalized) {
        List<String> options = field.options() == null ? List.of() : field.options();
        List<String> selected = new ArrayList<>();

        if (node != null && !node.isNull()) {
            if (!node.isArray()) {
                errors.put(key, "Invalid answer");
                return;
            }
            Set<String> seen = new HashSet<>();
            for (JsonNode item : node) {
                if (!item.isTextual()) {
                    errors.put(key, "Invalid answer");
                    return;
                }
                String value = item.asText().trim();
                if (!options.contains(value)) {
                    errors.put(key, "Please choose valid options");
                    return;
                }
                if (seen.add(value)) {
                    selected.add(value);
                }
            }
        }

        if (selected.isEmpty()) {
            if (field.required()) {
                errors.put(key, field.label() + " is required");
            }
            return;
        }
        normalized.put(field.id(), selected);
    }

    private String plain(double value) {
        return BigDecimal.valueOf(value).stripTrailingZeros().toPlainString();
    }
}