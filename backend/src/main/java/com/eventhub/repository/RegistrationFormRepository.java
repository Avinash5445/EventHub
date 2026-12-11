package com.eventhub.repository;

import com.eventhub.entity.RegistrationForm;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface RegistrationFormRepository extends JpaRepository<RegistrationForm, Long> {

    @Query("select f from RegistrationForm f where f.event.id = :eventId")
    Optional<RegistrationForm> findForEvent(@Param("eventId") Long eventId);
}