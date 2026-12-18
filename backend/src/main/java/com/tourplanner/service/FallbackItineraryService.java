package com.tourplanner.service;

import com.tourplanner.dto.TourDtos.ActivityItemDto;
import com.tourplanner.dto.TourDtos.ItineraryDayDto;
import com.tourplanner.dto.TourDtos.TourPlanRequest;
import com.tourplanner.model.TouristPlace;
import com.tourplanner.repository.TouristPlaceRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;

@Service
@RequiredArgsConstructor
@Slf4j
public class FallbackItineraryService {

    private static final String[] DEFAULT_SLOTS = {
            "09:00 AM - 12:00 PM",
            "01:30 PM - 04:30 PM",
            "05:30 PM - 08:30 PM"
    };

    private final TouristPlaceRepository touristPlaceRepository;

    public List<ItineraryDayDto> generateRuleBasedItinerary(TourPlanRequest request) {
        long totalDays = Math.max(1, Math.min(10, ChronoUnit.DAYS.between(request.startDate(), request.endDate()) + 1));
        int travelers = request.travelersCount() != null ? request.travelersCount() : 1;

        List<TouristPlace> cityPlaces = touristPlaceRepository
                .findByCityContainingIgnoreCase(request.destination().trim());

        boolean exactCityMatch = !cityPlaces.isEmpty();
        List<TouristPlace> pool = exactCityMatch
                ? cityPlaces
                : touristPlaceRepository.findByIsFallbackDefaultTrue();

        if (pool.isEmpty()) {
            return buildSyntheticFallback(request, totalDays, travelers);
        }

        BigDecimal perDayBudgetCap = request.budget()
                .divide(BigDecimal.valueOf(totalDays), 2, RoundingMode.HALF_UP);

        List<ItineraryDayDto> days = new ArrayList<>();
        int placeIndex = 0;

        for (int day = 1; day <= totalDays; day++) {
            List<ActivityItemDto> dayActivities = new ArrayList<>();
            BigDecimal dayCost = BigDecimal.ZERO;

            for (int slotIdx = 0; slotIdx < DEFAULT_SLOTS.length; slotIdx++) {
                TouristPlace place = pool.get(placeIndex % pool.size());
                placeIndex++;

                BigDecimal activityCost = place.getAvgCost()
                        .multiply(BigDecimal.valueOf(travelers))
                        .setScale(2, RoundingMode.HALF_UP);

                if (dayCost.add(activityCost).compareTo(perDayBudgetCap) > 0 && perDayBudgetCap.compareTo(BigDecimal.ZERO) > 0) {
                    activityCost = perDayBudgetCap
                            .divide(BigDecimal.valueOf(DEFAULT_SLOTS.length), 2, RoundingMode.HALF_UP);
                }

                String displayName = exactCityMatch
                        ? place.getName()
                        : request.destination() + " " + place.getCategory() + " Highlight (" + place.getName() + ")";

                dayActivities.add(new ActivityItemDto(
                        DEFAULT_SLOTS[slotIdx],
                        displayName,
                        place.getCategory(),
                        place.getDescription(),
                        activityCost,
                        place.getLatitude(),
                        place.getLongitude()
                ));
                dayCost = dayCost.add(activityCost);
            }

            days.add(new ItineraryDayDto(null, day, dayCost, dayActivities));
        }

        log.info("Generated rule-based fallback itinerary for destination='{}', days={}, cityMatch={}",
                request.destination(), totalDays, exactCityMatch);
        return days;
    }

    private List<ItineraryDayDto> buildSyntheticFallback(TourPlanRequest request, long totalDays, int travelers) {
        BigDecimal perDayBudget = request.budget()
                .divide(BigDecimal.valueOf(totalDays), 2, RoundingMode.HALF_UP);
        BigDecimal slotCost = perDayBudget
                .divide(BigDecimal.valueOf(3), 2, RoundingMode.HALF_UP);

        List<ItineraryDayDto> days = new ArrayList<>();
        for (int day = 1; day <= totalDays; day++) {
            List<ActivityItemDto> activities = List.of(
                    new ActivityItemDto(DEFAULT_SLOTS[0], request.destination() + " Heritage Walk", "Heritage",
                            "Morning guided walk covering historic landmarks for " + travelers + " traveler(s).", slotCost, null, null),
                    new ActivityItemDto(DEFAULT_SLOTS[1], request.destination() + " Cultural Museum & Market", "Culture",
                            "Afternoon exploration of local crafts, museums, and regional highlights.", slotCost, null, null),
                    new ActivityItemDto(DEFAULT_SLOTS[2], request.destination() + " Sunset & Local Cuisine", "Food",
                            "Evening scenic viewpoint followed by authentic local dining.", slotCost, null, null)
            );
            days.add(new ItineraryDayDto(null, day, perDayBudget, activities));
        }
        return days;
    }
}
