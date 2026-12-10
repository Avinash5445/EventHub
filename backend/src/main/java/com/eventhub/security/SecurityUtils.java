package com.eventhub.security;

import org.springframework.security.authentication.AuthenticationCredentialsNotFoundException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

public final class SecurityUtils {

    private SecurityUtils() {
    }

    public static AuthPrincipal currentPrincipal() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !(authentication.getPrincipal() instanceof AuthPrincipal)) {
            throw new AuthenticationCredentialsNotFoundException("Authentication required");
        }
        return (AuthPrincipal) authentication.getPrincipal();
    }

    /**
     * The ONLY trusted source of the tenant's organization ID.
     * Never accept an organizationId from a request body, path, or query string.
     */
    public static Long currentOrganizationId() {
        return currentPrincipal().organizationId();
    }
}
