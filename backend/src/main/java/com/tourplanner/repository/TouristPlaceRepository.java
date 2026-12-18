package com.tourplanner.repository;

import com.tourplanner.model.TouristPlace;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface TouristPlaceRepository extends JpaRepository<TouristPlace, Long> {
    List<TouristPlace> findByCityIgnoreCase(String city);
    List<TouristPlace> findByCityContainingIgnoreCase(String city);
    List<TouristPlace> findByIsFallbackDefaultTrue();
}
