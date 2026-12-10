package com.eventhub.security;

/**
 * The authenticated identity extracted from a verified JWT.
 * organizationId is the ONLY source of tenant identity on the server.
 */
public record AuthPrincipal(Long organizationId, String email) {
}
