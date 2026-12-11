package com.eventhub.service;

import com.eventhub.dto.LandingPageConfig;
import com.eventhub.dto.SectionConfig;
import com.eventhub.dto.SectionType;
import com.eventhub.exception.BadRequestException;
import com.fasterxml.jackson.databind.JsonNode;
import org.springframework.stereotype.Component;

import java.util.EnumMap;
import java.util.EnumSet;
import java.util.HashSet;
import java.util.Iterator;
import java.util.Map;
import java.util.Set;
import java.util.regex.Pattern;

/**
 * Strict, allow-list validation of every section's JSON content.
 * Unknown fields are rejected, text lengths are capped, and links/images are restricted
 * to safe values (http/https links, or images uploaded to this server).
 */
@Component
public class LandingPageValidator {

    private enum Kind { TEXT, IMAGE, LINK, EMAIL, PHONE }

    private record Field(int max, Kind kind) { }

    private record ListSpec(int maxItems, Map<String, Field> itemFields) { }

    private record Spec(Map<String, Field> fields, Map<String, ListSpec> lists) { }

    private static final Pattern HTTP_URL = Pattern.compile("^https?://[^\\s<>\"']+$");
    private static final Pattern UPLOAD_PATH = Pattern.compile("^/uploads/[A-Za-z0-9_./-]+$");
    private static final Pattern EMAIL = Pattern.compile("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$");
    private static final Pattern PHONE = Pattern.compile("^[0-9+()\\- ]*$");
    private static final Pattern ITEM_ID = Pattern.compile("^[A-Za-z0-9_-]{0,40}$");

    private static final Map<SectionType, Spec> SPECS = new EnumMap<>(SectionType.class);

    private static Field text(int max) {
        return new Field(max, Kind.TEXT);
    }

    private static Field image() {
        return new Field(300, Kind.IMAGE);
    }

    private static Field link(int max) {
        return new Field(max, Kind.LINK);
    }

    static {
        SPECS.put(SectionType.ABOUT, new Spec(
                Map.of("text", text(5000), "imageUrl", image()),
                Map.of()));

        SPECS.put(SectionType.SCHEDULE, new Spec(
                Map.of(),
                Map.of("items", new ListSpec(60, Map.of(
                        "day", text(40),
                        "time", text(40),
                        "title", text(150),
                        "description", text(500))))));

        SPECS.put(SectionType.SPEAKERS, new Spec(
                Map.of(),
                Map.of("items", new ListSpec(30, Map.of(
                        "name", text(100),
                        "role", text(150),
                        "bio", text(600),
                        "photoUrl", image())))));

        SPECS.put(SectionType.SPONSORS, new Spec(
                Map.of(),
                Map.of("items", new ListSpec(40, Map.of(
                        "name", text(100),
                        "tier", text(50),
                        "logoUrl", image(),
                        "website", link(300))))));

        SPECS.put(SectionType.VENUE, new Spec(
                Map.of(
                        "name", text(255),
                        "address", text(300),
                        "mapUrl", link(500),
                        "notes", text(1000)),
                Map.of()));

        SPECS.put(SectionType.FAQS, new Spec(
                Map.of(),
                Map.of("items", new ListSpec(30, Map.of(
                        "question", text(200),
                        "answer", text(1000))))));

        SPECS.put(SectionType.CONTACT, new Spec(
                Map.of(
                        "email", new Field(190, Kind.EMAIL),
                        "phone", new Field(30, Kind.PHONE),
                        "website", link(300),
                        "notes", text(500)),
                Map.of()));
    }

    public void validate(LandingPageConfig config) {
        Set<SectionType> seenTypes = EnumSet.noneOf(SectionType.class);
        Set<String> seenIds = new HashSet<>();

        for (SectionConfig section : config.sections()) {
            if (!seenTypes.add(section.type())) {
                throw bad("Each section type can be used only once (" + section.type() + ")");
            }
            if (!seenIds.add(section.id())) {
                throw bad("Duplicate section id: " + section.id());
            }
            validateContent(section);
        }
    }

    private void validateContent(SectionConfig section) {
        String label = section.type().name();
        JsonNode content = section.content();
        if (content == null || !content.isObject()) {
            throw bad(label + " content must be an object");
        }

        Spec spec = SPECS.get(section.type());
        Iterator<Map.Entry<String, JsonNode>> iterator = content.fields();
        while (iterator.hasNext()) {
            Map.Entry<String, JsonNode> entry = iterator.next();
            String name = entry.getKey();
            JsonNode value = entry.getValue();

            if (spec.fields().containsKey(name)) {
                validateField(label + "." + name, spec.fields().get(name), value);
            } else if (spec.lists().containsKey(name)) {
                validateList(label + "." + name, spec.lists().get(name), value);
            } else {
                throw bad("Unknown field '" + name + "' in section " + label);
            }
        }
    }

    private void validateList(String path, ListSpec spec, JsonNode value) {
        if (value == null || value.isNull()) {
            return;
        }
        if (!value.isArray()) {
            throw bad(path + " must be a list");
        }
        if (value.size() > spec.maxItems()) {
            throw bad(path + " can have at most " + spec.maxItems() + " items");
        }

        int index = 0;
        for (JsonNode item : value) {
            String itemPath = path + "[" + index + "]";
            if (!item.isObject()) {
                throw bad(itemPath + " must be an object");
            }
            Iterator<Map.Entry<String, JsonNode>> iterator = item.fields();
            while (iterator.hasNext()) {
                Map.Entry<String, JsonNode> entry = iterator.next();
                String name = entry.getKey();
                JsonNode fieldValue = entry.getValue();

                if ("id".equals(name)) {
                    if (!fieldValue.isNull()
                            && (!fieldValue.isTextual() || !ITEM_ID.matcher(fieldValue.asText()).matches())) {
                        throw bad(itemPath + ".id is invalid");
                    }
                } else if (spec.itemFields().containsKey(name)) {
                    validateField(itemPath + "." + name, spec.itemFields().get(name), fieldValue);
                } else {
                    throw bad("Unknown field '" + name + "' in " + itemPath);
                }
            }
            index++;
        }
    }

    private void validateField(String path, Field field, JsonNode value) {
        if (value == null || value.isNull()) {
            return;
        }
        if (!value.isTextual()) {
            throw bad(path + " must be text");
        }
        String text = value.asText();
        if (text.length() > field.max()) {
            throw bad(path + " must be at most " + field.max() + " characters");
        }
        if (text.isEmpty()) {
            return;
        }

        switch (field.kind()) {
            case IMAGE:
                if (!UPLOAD_PATH.matcher(text).matches() || text.contains("..")) {
                    throw bad(path + " must be an image uploaded through the builder");
                }
                break;
            case LINK:
                if (!HTTP_URL.matcher(text).matches()) {
                    throw bad(path + " must start with http:// or https://");
                }
                break;
            case EMAIL:
                if (!EMAIL.matcher(text).matches()) {
                    throw bad(path + " must be a valid email address");
                }
                break;
            case PHONE:
                if (!PHONE.matcher(text).matches()) {
                    throw bad(path + " may contain only digits, spaces, + ( ) and -");
                }
                break;
            default:
                break;
        }
    }

    private BadRequestException bad(String message) {
        return new BadRequestException(message);
    }
}
