package com.eventhub.service;

import com.eventhub.dto.DashboardStatsResponse;
import com.eventhub.entity.EventStatus;
import com.eventhub.repository.EventRepository;
import com.eventhub.repository.RegistrationRepository;
import com.eventhub.security.SecurityUtils;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

@Service
public class DashboardService {

    private final EventRepository eventRepository;
    private final RegistrationRepository registrationRepository;

    public DashboardService(EventRepository eventRepository,
                            RegistrationRepository registrationRepository) {
        this.eventRepository = eventRepository;
        this.registrationRepository = registrationRepository;
    }

    @Transactional(readOnly = true)
    public DashboardStatsResponse getStats() {
        Long organizationId = SecurityUtils.currentOrganizationId();
        return new DashboardStatsResponse(
                eventRepository.countForOrganization(organizationId),
                eventRepository.countForOrganizationByStatus(organizationId, EventStatus.DRAFT),
                eventRepository.countForOrganizationByStatus(organizationId, EventStatus.PUBLISHED),
                eventRepository.countForOrganizationByStatus(organizationId, EventStatus.CLOSED),
                eventRepository.countUpcoming(organizationId, EventStatus.CLOSED, LocalDateTime.now()),
                registrationRepository.countForOrganization(organizationId)
        );
    }
}