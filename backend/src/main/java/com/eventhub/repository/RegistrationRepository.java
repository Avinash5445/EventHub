package com.eventhub.repository;

import com.eventhub.entity.Registration;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

@Repository
public interface RegistrationRepository extends JpaRepository<Registration, Long> {

    boolean existsByRegistrationCode(String registrationCode);

    @Query("select count(r) from Registration r where r.event.id = :eventId and r.email = :email")
    long countByEventAndEmail(@Param("eventId") Long eventId, @Param("email") String email);

    @Modifying
    @Transactional
    @Query("update Registration r set r.confirmationEmailSent = true where r.id = :id")
    int markConfirmationEmailSent(@Param("id") Long id);
}