package com.eventhub.repository;

import com.eventhub.entity.TicketCategory;
import org.springframework.data.jpa.repository.JpaRepository;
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
}