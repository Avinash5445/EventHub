package com.eventhub.repository;

import com.eventhub.entity.TicketCategory;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface TicketCategoryRepository extends JpaRepository<TicketCategory, Long> {

    @Query("select t from TicketCategory t where t.event.id = :eventId order by t.id asc")
    List<TicketCategory> findForEvent(@Param("eventId") Long eventId);

    // Always scoped by event: a category id alone is never trusted.
    @Query("select t from TicketCategory t where t.id = :id and t.event.id = :eventId")
    Optional<TicketCategory> findInEvent(@Param("id") Long id, @Param("eventId") Long eventId);

    @Query("select count(t) from TicketCategory t where t.event.id = :eventId")
    long countForEvent(@Param("eventId") Long eventId);

    @Query("select count(t) from TicketCategory t where t.event.id = :eventId and lower(t.name) = lower(:name)")
    long countByNameInEvent(@Param("eventId") Long eventId, @Param("name") String name);

    @Query("select count(t) from TicketCategory t where t.event.id = :eventId "
            + "and lower(t.name) = lower(:name) and t.id <> :excludeId")
    long countByNameInEventExcluding(@Param("eventId") Long eventId,
                                     @Param("name") String name,
                                     @Param("excludeId") Long excludeId);

    /**
     * Atomically takes one seat if (and only if) one is left. Returns 1 on success and 0 when
     * the category is full. A single conditional UPDATE is race-free: concurrent bookings are
     * serialized by the database row lock, so capacity can never be exceeded.
     */
    @Modifying(flushAutomatically = true)
    @Query("update TicketCategory t set t.registeredCount = t.registeredCount + 1 "
            + "where t.id = :id and t.registeredCount < t.capacity")
    int reserveSeat(@Param("id") Long id);

    @Modifying(flushAutomatically = true)
    @Query("delete from TicketCategory t where t.event.id = :eventId")
    int deleteForEvent(@Param("eventId") Long eventId);
}