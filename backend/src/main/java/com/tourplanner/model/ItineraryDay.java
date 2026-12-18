package com.tourplanner.model;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;

@Entity
@Table(name = "itinerary_days")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ItineraryDay {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "tour_request_id", nullable = false)
    private TourRequest tourRequest;

    @Column(name = "day_number", nullable = false)
    private Integer dayNumber;

    @Column(name = "activities_json", nullable = false, columnDefinition = "TEXT")
    private String activitiesJson;

    @Column(name = "estimated_cost", nullable = false, precision = 12, scale = 2)
    @Builder.Default
    private BigDecimal estimatedCost = BigDecimal.ZERO;
}
