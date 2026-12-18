package com.tourplanner.repository;

import com.tourplanner.model.TourRequest;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface TourRequestRepository extends JpaRepository<TourRequest, Long> {
    List<TourRequest> findByUserIdOrderByCreatedAtDesc(Long userId);
    long countByUserId(Long userId);
}
