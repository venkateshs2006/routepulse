package com.tourplanner.dto;

import jakarta.validation.constraints.NotNull;

import java.time.OffsetDateTime;

public final class TrackingDtos {

    private TrackingDtos() {}

    public record LocationUpdateRequest(
            @NotNull(message = "Latitude is required")
            Double latitude,

            @NotNull(message = "Longitude is required")
            Double longitude,

            Integer currentDayNumber,
            Boolean delayed,
            String eventType // CHECK_IN or CHECK_OUT
    ) {}

    public record LocationLogResponse(
            Long id,
            Long tourRequestId,
            String destination,
            Double latitude,
            Double longitude,
            OffsetDateTime loggedAt,
            String alertGenerated
    ) {}
}
