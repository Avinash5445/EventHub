package com.eventhub.security;

import com.eventhub.entity.Organization;
import com.eventhub.repository.OrganizationRepository;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

@Service
public class OrganizationUserDetailsService implements UserDetailsService {

    private final OrganizationRepository organizationRepository;

    public OrganizationUserDetailsService(OrganizationRepository organizationRepository) {
        this.organizationRepository = organizationRepository;
    }

    @Override
    public UserDetails loadUserByUsername(String email) throws UsernameNotFoundException {
        Organization org = organizationRepository.findByEmail(email.trim().toLowerCase())
                .orElseThrow(() -> new UsernameNotFoundException("Organization not found"));

        return User.withUsername(org.getEmail())
                .password(org.getPasswordHash())
                .roles("ORGANIZATION")
                .build();
    }
}
