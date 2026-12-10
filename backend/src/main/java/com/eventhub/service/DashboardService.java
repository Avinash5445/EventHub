package com.eventhub.service;

import com.eventhub.dto.DashboardStatsResponse;
import com.eventhub.entity.EventStatus;
import com.eventhub.repository.EventRepository;
import com.eventhub.security.SecurityUtils;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

@Service
public class DashboardService {

    private final EventRepository eventRepository;

    public DashboardService(EventRepository eventRepository) {
        this.eventRepository = eventRepository;
    }

    @Transactional(readOnly = true)
    public DashboardStatsResponse getStats() {
        Long organizationId = SecurityUtils.currentOrganizationId();
        return new DashboardStatsResponse(
                eventRepository.countForOrganization(organizationId),
                eventRepository.countForOrganizationByStatus(organizationId, EventStatus.DRAFT),
                eventRepository.countForOrganizationByStatus(organizationId, EventStatus.PUBLISHED),
                eventRepository.countForOrganizationByStatus(organizationId, EventStatus.CLOSED),
                eventRepository.countUpcoming(organizationId, EventStatus.CLOSED, LocalDateTime.now())
        );
    }
}
