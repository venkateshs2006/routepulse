package com.tourplanner.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;
import java.time.OffsetDateTime;

public final class PlaceReviewDtos {

    private PlaceReviewDtos() {}

    public record TouristPlaceDto(
            Long id,
            String name,
            String city,
            String category,
            String description,
            BigDecimal avgCost,
            String bestTimeToVisit,
            Double latitude,
            Double longitude,
            Boolean isFallbackDefault,
            Double averageRating,
            Long reviewCount
    ) {}

    public record CreateReviewRequest(
            @NotNull(message = "Place ID is required")
            Long placeId,

            @NotNull(message = "Rating is required")
            @Min(1)
            @Max(5)
            Integer rating,

            String comment
    ) {}

    public record ReviewResponse(
            Long id,
            Long userId,
            String userName,
            Long placeId,
            String placeName,
            String city,
            Integer rating,
            String comment,
            OffsetDateTime createdAt
    ) {}
}
