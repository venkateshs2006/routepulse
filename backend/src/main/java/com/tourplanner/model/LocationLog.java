package com.tourplanner.model;

import jakarta.persistence.*;
import lombok.*;

import java.time.OffsetDateTime;

@Entity
@Table(name = "location_logs")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class LocationLog {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "tour_request_id", nullable = false)
    private TourRequest tourRequest;

    @Column(nullable = false)
    private Double latitude;

    @Column(nullable = false)
    private Double longitude;

    @Column(name = "logged_at", nullable = false, updatable = false)
    @Builder.Default
    private OffsetDateTime loggedAt = OffsetDateTime.now();

    @Column(name = "alert_generated", columnDefinition = "TEXT")
    private String alertGenerated;
}
