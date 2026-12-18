package com.tourplanner.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.tourplanner.dto.TourDtos.*;
import com.tourplanner.exception.BadRequestException;
import com.tourplanner.exception.ResourceNotFoundException;
import com.tourplanner.exception.UnauthorizedException;
import com.tourplanner.model.ItineraryDay;
import com.tourplanner.model.TourRequest;
import com.tourplanner.model.User;
import com.tourplanner.repository.ItineraryDayRepository;
import com.tourplanner.repository.TourRequestRepository;
import com.tourplanner.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;

@Service
@RequiredArgsConstructor
@Slf4j
public class TourPlanningService {

    private final TourRequestRepository tourRequestRepository;
    private final ItineraryDayRepository itineraryDayRepository;
    private final UserRepository userRepository;
    private final GeminiItineraryService geminiItineraryService;
    private final FallbackItineraryService fallbackItineraryService;
    private final ActivityLogService activityLogService;
    private final ObjectMapper objectMapper;

    @Value("${app.razorpay.per-tour-price:499.00}")
    private BigDecimal perTourPrice;

    @Transactional
    public TourPlanResponse createTourPlan(Long userId, TourPlanRequest request) {
        if (request.endDate().isBefore(request.startDate())) {
            throw new BadRequestException("End date cannot be before start date");
        }

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        List<ItineraryDayDto> generatedDays;
        TourRequest.GenerationSource source = TourRequest.GenerationSource.AI_GEMINI;

        try {
            generatedDays = geminiItineraryService.generateItinerary(request);
        } catch (Exception ex) {
            log.warn("Gemini AI unavailable ({}); activating PostgreSQL rule-based fallback.", ex.getMessage());
            generatedDays = fallbackItineraryService.generateRuleBasedItinerary(request);
            source = TourRequest.GenerationSource.FALLBACK_RULE_BASED;
        }

        TourRequest.PaymentStatus initialPaymentStatus =
                user.getSubscriptionStatus() == User.SubscriptionStatus.ACTIVE_PRO
                        ? TourRequest.PaymentStatus.UNLOCKED_BY_SUBSCRIPTION
                        : TourRequest.PaymentStatus.PENDING;

        TourRequest tour = TourRequest.builder()
                .user(user)
                .destination(request.destination().trim())
                .startDate(request.startDate())
                .endDate(request.endDate())
                .budget(request.budget())
                .travelersCount(request.travelersCount() != null ? request.travelersCount() : 1)
                .interests(request.interests())
                .status(TourRequest.TourStatus.PLANNED)
                .paymentStatus(initialPaymentStatus)
                .generationSource(source)
                .build();

        TourRequest savedTour = tourRequestRepository.save(tour);

        for (ItineraryDayDto dayDto : generatedDays) {
            String activitiesJson = serializeActivities(dayDto.activities());
            ItineraryDay entity = ItineraryDay.builder()
                    .tourRequest(savedTour)
                    .dayNumber(dayDto.dayNumber())
                    .activitiesJson(activitiesJson)
                    .estimatedCost(dayDto.estimatedCost() != null ? dayDto.estimatedCost() : BigDecimal.ZERO)
                    .build();
            itineraryDayRepository.save(entity);
        }

        activityLogService.log(userId, "TOUR_PLANNED", "/api/tours/plan",
                "destination=" + savedTour.getDestination() + ", source=" + source.name());

        return toResponse(savedTour);
    }

    @Transactional(readOnly = true)
    public List<TourPlanResponse> getUserTours(Long userId) {
        return tourRequestRepository.findByUserIdOrderByCreatedAtDesc(userId)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public TourPlanResponse getTourById(Long userId, boolean isAdmin, Long tourId) {
        TourRequest tour = tourRequestRepository.findById(tourId)
                .orElseThrow(() -> new ResourceNotFoundException("Tour not found"));

        if (!isAdmin && !tour.getUser().getId().equals(userId)) {
            throw new UnauthorizedException("You do not have access to this tour");
        }
        return toResponse(tour);
    }

    @Transactional
    public TourPlanResponse updateStatus(Long userId, Long tourId, UpdateTourStatusRequest request) {
        TourRequest tour = tourRequestRepository.findById(tourId)
                .orElseThrow(() -> new ResourceNotFoundException("Tour not found"));

        if (!tour.getUser().getId().equals(userId)) {
            throw new UnauthorizedException("You do not have access to this tour");
        }

        TourRequest.TourStatus newStatus;
        try {
            newStatus = TourRequest.TourStatus.valueOf(request.status().toUpperCase());
        } catch (IllegalArgumentException ex) {
            throw new BadRequestException("Invalid tour status: " + request.status());
        }

        if (newStatus == TourRequest.TourStatus.ACTIVE
                && tour.getPaymentStatus() == TourRequest.PaymentStatus.PENDING) {
            throw new BadRequestException("Please complete payment or activate a Pro subscription to start this tour.");
        }

        tour.setStatus(newStatus);
        TourRequest updated = tourRequestRepository.save(tour);

        activityLogService.log(userId, "TOUR_STATUS_UPDATED", "/api/tours/" + tourId + "/status",
                "status=" + newStatus.name());

        return toResponse(updated);
    }

    public TourPlanResponse toResponse(TourRequest tour) {
        List<ItineraryDayDto> days = itineraryDayRepository
                .findByTourRequestIdOrderByDayNumberAsc(tour.getId())
                .stream()
                .map(day -> new ItineraryDayDto(
                        day.getId(),
                        day.getDayNumber(),
                        day.getEstimatedCost(),
                        deserializeActivities(day.getActivitiesJson())
                ))
                .toList();

        boolean unlocked = tour.getPaymentStatus() == TourRequest.PaymentStatus.PAID
                || tour.getPaymentStatus() == TourRequest.PaymentStatus.UNLOCKED_BY_SUBSCRIPTION;

        return new TourPlanResponse(
                tour.getId(),
                tour.getDestination(),
                tour.getStartDate(),
                tour.getEndDate(),
                tour.getBudget(),
                tour.getTravelersCount(),
                tour.getInterests(),
                tour.getStatus().name(),
                tour.getPaymentStatus().name(),
                tour.getGenerationSource().name(),
                unlocked,
                perTourPrice,
                tour.getCreatedAt(),
                days
        );
    }

    private String serializeActivities(List<ActivityItemDto> activities) {
        try {
            return objectMapper.writeValueAsString(activities);
        } catch (Exception ex) {
            return "[]";
        }
    }

    private List<ActivityItemDto> deserializeActivities(String json) {
        try {
            return objectMapper.readValue(json, new TypeReference<>() {});
        } catch (Exception ex) {
            return List.of();
        }
    }
}
