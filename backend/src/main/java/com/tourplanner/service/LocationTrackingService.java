package com.tourplanner.service;

import com.tourplanner.dto.TrackingDtos.LocationLogResponse;
import com.tourplanner.dto.TrackingDtos.LocationUpdateRequest;
import com.tourplanner.exception.BadRequestException;
import com.tourplanner.exception.ResourceNotFoundException;
import com.tourplanner.exception.UnauthorizedException;
import com.tourplanner.model.LocationLog;
import com.tourplanner.model.TourRequest;
import com.tourplanner.model.TouristPlace;
import com.tourplanner.repository.LocationLogRepository;
import com.tourplanner.repository.TourRequestRepository;
import com.tourplanner.repository.TouristPlaceRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Comparator;
import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class LocationTrackingService {

    private final LocationLogRepository locationLogRepository;
    private final TourRequestRepository tourRequestRepository;
    private final TouristPlaceRepository touristPlaceRepository;
    private final ActivityLogService activityLogService;

    @Transactional
    public LocationLogResponse logLocation(Long userId, Long tourId, LocationUpdateRequest request) {
        TourRequest tour = tourRequestRepository.findById(tourId)
                .orElseThrow(() -> new ResourceNotFoundException("Tour not found"));

        if (!tour.getUser().getId().equals(userId)) {
            throw new UnauthorizedException("You do not have access to this tour");
        }

        if (tour.getPaymentStatus() == TourRequest.PaymentStatus.PENDING) {
            throw new BadRequestException("Unlock this tour plan via payment or Pro subscription to enable live tracking & alerts.");
        }

        if (tour.getStatus() == TourRequest.TourStatus.PLANNED) {
            tour.setStatus(TourRequest.TourStatus.ACTIVE);
            tourRequestRepository.save(tour);
        }

        String eventType = (request.eventType() != null && !request.eventType().isBlank())
                ? request.eventType().toUpperCase()
                : "CHECK_IN";

        String alert = "[" + eventType + "] " + evaluateRulesAndGenerateAlert(tour, request);

        LocationLog saved = locationLogRepository.save(LocationLog.builder()
                .tourRequest(tour)
                .latitude(request.latitude())
                .longitude(request.longitude())
                .alertGenerated(alert)
                .build());

        activityLogService.log(userId, "LOCATION_" + eventType, "/api/tours/" + tourId + "/location",
                "lat=" + request.latitude() + ", lng=" + request.longitude());

        return toResponse(saved);
    }

    @Transactional(readOnly = true)
    public List<LocationLogResponse> getMyLocations(Long userId) {
        return locationLogRepository.findByTourRequestUserIdOrderByLoggedAtDesc(userId)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<LocationLogResponse> getLocations(Long userId, boolean isAdmin, Long tourId) {
        TourRequest tour = tourRequestRepository.findById(tourId)
                .orElseThrow(() -> new ResourceNotFoundException("Tour not found"));

        if (!isAdmin && !tour.getUser().getId().equals(userId)) {
            throw new UnauthorizedException("You do not have access to this tour");
        }

        return locationLogRepository.findByTourRequestIdOrderByLoggedAtDesc(tourId)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    private String evaluateRulesAndGenerateAlert(TourRequest tour, LocationUpdateRequest request) {
        StringBuilder alert = new StringBuilder();

        if (Boolean.TRUE.equals(request.delayed())) {
            alert.append("Delay Alert: You are running behind schedule for Day ")
                    .append(request.currentDayNumber() != null ? request.currentDayNumber() : 1)
                    .append(". Consider skipping low-priority stops or shifting your evening slot by 45 minutes. ");
        }

        List<TouristPlace> cityPlaces = touristPlaceRepository
                .findByCityContainingIgnoreCase(tour.getDestination());
        List<TouristPlace> candidates = cityPlaces.isEmpty()
                ? touristPlaceRepository.findAll()
                : cityPlaces;

        Optional<PlaceDistance> nearest = candidates.stream()
                .filter(p -> p.getLatitude() != null && p.getLongitude() != null)
                .map(p -> new PlaceDistance(p, haversineKm(
                        request.latitude(), request.longitude(), p.getLatitude(), p.getLongitude())))
                .min(Comparator.comparingDouble(PlaceDistance::distanceKm));

        if (nearest.isPresent()) {
            PlaceDistance pd = nearest.get();
            if (pd.distanceKm() <= 5.0) {
                alert.append(String.format(
                        "Nearby Spot: You are %.1f km from %s (%s). Best time: %s.",
                        pd.distanceKm(), pd.place().getName(), pd.place().getCategory(), pd.place().getBestTimeToVisit()));
            } else if (pd.distanceKm() > 50.0) {
                alert.append(String.format(
                        "Route Reminder: You are %.1f km away from %s (%s). Plan transit early to stay on schedule.",
                        pd.distanceKm(), pd.place().getName(), tour.getDestination()));
            } else {
                alert.append(String.format(
                        "On Track: Nearest itinerary landmark is %s (%.1f km away).",
                        pd.place().getName(), pd.distanceKm()));
            }
        } else if (alert.isEmpty()) {
            alert.append("Location logged for ").append(tour.getDestination()).append(". You are on schedule!");
        }

        return alert.toString().trim();
    }

    private double haversineKm(double lat1, double lon1, double lat2, double lon2) {
        final double R = 6371.0;
        double dLat = Math.toRadians(lat2 - lat1);
        double dLon = Math.toRadians(lon2 - lon1);
        double a = Math.sin(dLat / 2) * Math.sin(dLat / 2)
                + Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2))
                * Math.sin(dLon / 2) * Math.sin(dLon / 2);
        return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    }

    private LocationLogResponse toResponse(LocationLog logEntry) {
        return new LocationLogResponse(
                logEntry.getId(),
                logEntry.getTourRequest().getId(),
                logEntry.getTourRequest().getDestination(),
                logEntry.getLatitude(),
                logEntry.getLongitude(),
                logEntry.getLoggedAt(),
                logEntry.getAlertGenerated()
        );
    }

    private record PlaceDistance(TouristPlace place, double distanceKm) {}
}
