package com.eventhub.repository;

import com.eventhub.entity.Event;
import com.eventhub.entity.EventStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface EventRepository extends JpaRepository<Event, Long> {

    @Query("select e from Event e where e.organization.id = :orgId order by e.createdAt desc")
    List<Event> findForOrganization(@Param("orgId") Long orgId);

    // Ownership-scoped lookup: an event is only returned if it belongs to the given organization.
    @Query("select e from Event e where e.id = :id and e.organization.id = :orgId")
    Optional<Event> findOwned(@Param("id") Long id, @Param("orgId") Long orgId);

    // Public lookup used by the visitor-facing page; callers must filter by status.
    Optional<Event> findBySlug(String slug);

    boolean existsBySlug(String slug);

    @Query("select count(e) from Event e where e.organization.id = :orgId")
    long countForOrganization(@Param("orgId") Long orgId);

    @Query("select count(e) from Event e where e.organization.id = :orgId and e.status = :status")
    long countForOrganizationByStatus(@Param("orgId") Long orgId, @Param("status") EventStatus status);

    @Query("select count(e) from Event e where e.organization.id = :orgId "
            + "and e.status <> :excluded and e.startDateTime > :now")
    long countUpcoming(@Param("orgId") Long orgId,
                       @Param("excluded") EventStatus excluded,
                       @Param("now") LocalDateTime now);
}