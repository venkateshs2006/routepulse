package com.tourplanner.repository;

import com.tourplanner.model.Review;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface ReviewRepository extends JpaRepository<Review, Long> {

    @Query("SELECT r FROM Review r JOIN FETCH r.user JOIN FETCH r.place WHERE r.place.id = :placeId ORDER BY r.createdAt DESC")
    List<Review> findByPlaceIdOrderByCreatedAtDesc(@Param("placeId") Long placeId);

    @Query("SELECT r FROM Review r JOIN FETCH r.user JOIN FETCH r.place ORDER BY r.createdAt DESC")
    List<Review> findAllByOrderByCreatedAtDesc();
}
