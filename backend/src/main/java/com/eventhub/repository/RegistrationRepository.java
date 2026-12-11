package com.eventhub.repository;

import com.eventhub.entity.Registration;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Repository
public interface RegistrationRepository extends JpaRepository<Registration, Long> {

    boolean existsByRegistrationCode(String registrationCode);

    @Query("select count(r) from Registration r where r.event.id = :eventId and r.email = :email")
    long countByEventAndEmail(@Param("eventId") Long eventId, @Param("email") String email);

    @Query("select count(r) from Registration r where r.event.id = :eventId")
    long countForEvent(@Param("eventId") Long eventId);

    @Query("select count(r) from Registration r where r.event.organization.id = :orgId")
    long countForOrganization(@Param("orgId") Long orgId);

    // Newest first. The ticket category is fetched in the same query (no N+1).
    @Query("select r from Registration r join fetch r.ticketCategory "
            + "where r.event.id = :eventId order by r.createdAt desc, r.id desc")
    List<Registration> findForEvent(@Param("eventId") Long eventId, Pageable pageable);

    @Modifying
    @Transactional
    @Query("update Registration r set r.confirmationEmailSent = true where r.id = :id")
    int markConfirmationEmailSent(@Param("id") Long id);

    @Modifying(flushAutomatically = true)
    @Query("delete from Registration r where r.event.id = :eventId")
    int deleteForEvent(@Param("eventId") Long eventId);
}