package com.tourplanner.model;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;

@Entity
@Table(name = "tourist_places")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TouristPlace {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 180)
    private String name;

    @Column(nullable = false, length = 120)
    private String city;

    @Column(nullable = false, length = 80)
    private String category;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String description;

    @Column(name = "avg_cost", nullable = false, precision = 10, scale = 2)
    @Builder.Default
    private BigDecimal avgCost = BigDecimal.ZERO;

    @Column(name = "best_time_to_visit", nullable = false, length = 120)
    private String bestTimeToVisit;

    private Double latitude;

    private Double longitude;

    @Column(name = "is_fallback_default", nullable = false)
    @Builder.Default
    private Boolean isFallbackDefault = false;
}
