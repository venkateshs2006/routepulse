package com.tourplanner.repository;

import com.tourplanner.model.LocationLog;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface LocationLogRepository extends JpaRepository<LocationLog, Long> {
    List<LocationLog> findByTourRequestIdOrderByLoggedAtDesc(Long tourRequestId);
    List<LocationLog> findByTourRequestUserIdOrderByLoggedAtDesc(Long userId);
    long countByTourRequestUserId(Long userId);
}
