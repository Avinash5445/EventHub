package com.eventhub.service;

import com.eventhub.dto.AuthResponse;
import com.eventhub.dto.LoginRequest;
import com.eventhub.dto.OrganizationResponse;
import com.eventhub.dto.SignupRequest;
import com.eventhub.entity.Organization;
import com.eventhub.exception.BadRequestException;
import com.eventhub.exception.ConflictException;
import com.eventhub.exception.ResourceNotFoundException;
import com.eventhub.repository.OrganizationRepository;
import com.eventhub.security.JwtService;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Service
public class AuthService {

    private final OrganizationRepository organizationRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;
    private final FileStorageService fileStorageService;

    public AuthService(OrganizationRepository organizationRepository,
                       PasswordEncoder passwordEncoder,
                       AuthenticationManager authenticationManager,
                       JwtService jwtService,
                       FileStorageService fileStorageService) {
        this.organizationRepository = organizationRepository;
        this.passwordEncoder = passwordEncoder;
        this.authenticationManager = authenticationManager;
        this.jwtService = jwtService;
        this.fileStorageService = fileStorageService;
    }

    public AuthResponse signup(SignupRequest request) {
        String email = request.getEmail().trim().toLowerCase();

        if (organizationRepository.existsByEmail(email)) {
            throw new ConflictException("An organization with this email already exists");
        }

        String phone = request.getPhone().replaceAll("[\\s()\\-]", "");
        if (!phone.matches("^\\+?[0-9]{7,15}$")) {
            throw new BadRequestException("Enter a valid phone number (7 to 15 digits)");
        }

        String logoUrl = null;
        if (request.getLogo() != null && !request.getLogo().isEmpty()) {
            logoUrl = fileStorageService.storeImage(request.getLogo(), "logos");
        }

        Organization organization = new Organization();
        organization.setName(request.getName().trim());
        organization.setEmail(email);
        organization.setPhone(phone);
        organization.setPasswordHash(passwordEncoder.encode(request.getPassword()));
        organization.setDescription(
                request.getDescription() == null || request.getDescription().isBlank()
                        ? null
                        : request.getDescription().trim()
        );
        organization.setLogoUrl(logoUrl);

        try {
            organization = organizationRepository.saveAndFlush(organization);
        } catch (DataIntegrityViolationException ex) {
            fileStorageService.deleteQuietly(logoUrl);
            throw new ConflictException("An organization with this email already exists");
        } catch (RuntimeException ex) {
            fileStorageService.deleteQuietly(logoUrl);
            throw ex;
        }

        String token = jwtService.generateToken(organization.getId(), organization.getEmail());
        return new AuthResponse(token, OrganizationResponse.from(organization));
    }

    public AuthResponse login(LoginRequest request) {
        String email = request.email().trim().toLowerCase();

        // Throws BadCredentialsException on failure -> mapped to 401 by GlobalExceptionHandler
        authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(email, request.password())
        );

        Organization organization = organizationRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("Organization not found"));

        String token = jwtService.generateToken(organization.getId(), organization.getEmail());
        return new AuthResponse(token, OrganizationResponse.from(organization));
    }
}