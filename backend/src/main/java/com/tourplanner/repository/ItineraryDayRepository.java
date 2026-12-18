package com.tourplanner.repository;

import com.tourplanner.model.ItineraryDay;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ItineraryDayRepository extends JpaRepository<ItineraryDay, Long> {
    List<ItineraryDay> findByTourRequestIdOrderByDayNumberAsc(Long tourRequestId);
}
