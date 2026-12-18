package com.tourplanner.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.List;

public final class TourDtos {

    private TourDtos() {}

    public record TourPlanRequest(
            @NotBlank(message = "Destination is required")
            String destination,

            @NotNull(message = "Start date is required")
            LocalDate startDate,

            @NotNull(message = "End date is required")
            LocalDate endDate,

            @NotNull(message = "Budget is required")
            @DecimalMin(value = "500.0", message = "Budget must be at least 500")
            BigDecimal budget,

            @Min(value = 1, message = "At least 1 traveler required")
            Integer travelersCount,

            String interests
    ) {}

    public record ActivityItemDto(
            String timeSlot,
            String placeName,
            String category,
            String description,
            BigDecimal estimatedCost,
            Double latitude,
            Double longitude
    ) {}

    public record ItineraryDayDto(
            Long id,
            Integer dayNumber,
            BigDecimal estimatedCost,
            List<ActivityItemDto> activities
    ) {}

    public record TourPlanResponse(
            Long id,
            String destination,
            LocalDate startDate,
            LocalDate endDate,
            BigDecimal budget,
            Integer travelersCount,
            String interests,
            String status,
            String paymentStatus,
            String generationSource,
            boolean unlocked,
            BigDecimal unlockPrice,
            OffsetDateTime createdAt,
            List<ItineraryDayDto> days
    ) {}

    public record UpdateTourStatusRequest(
            @NotBlank(message = "Status is required")
            String status
    ) {}
}
