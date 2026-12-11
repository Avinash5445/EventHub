package com.eventhub.repository;

import com.eventhub.entity.LandingPage;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface LandingPageRepository extends JpaRepository<LandingPage, Long> {

    @Query("select lp from LandingPage lp where lp.event.id = :eventId")
    Optional<LandingPage> findForEvent(@Param("eventId") Long eventId);

    @Modifying(flushAutomatically = true)
    @Query("delete from LandingPage lp where lp.event.id = :eventId")
    int deleteForEvent(@Param("eventId") Long eventId);
}