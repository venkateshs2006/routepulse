package com.tourplanner.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.tourplanner.dto.TourDtos.ActivityItemDto;
import com.tourplanner.dto.TourDtos.ItineraryDayDto;
import com.tourplanner.dto.TourDtos.TourPlanRequest;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.TimeUnit;

@Service
@RequiredArgsConstructor
@Slf4j
public class GeminiItineraryService {

    private final ChatClient chatClient;
    private final ObjectMapper objectMapper;

    @Value("${spring.ai.openai.api-key:}")
    private String apiKey;

    @Value("${app.ai.timeout-seconds:12}")
    private long timeoutSeconds;

    public List<ItineraryDayDto> generateItinerary(TourPlanRequest request) throws Exception {
        if (apiKey == null || apiKey.isBlank() || apiKey.startsWith("unconfigured")) {
            throw new IllegalStateException("Gemini API key is not configured; using fallback engine.");
        }

        long totalDays = Math.max(1, ChronoUnit.DAYS.between(request.startDate(), request.endDate()) + 1);
        int travelers = request.travelersCount() != null ? request.travelersCount() : 1;
        String interests = (request.interests() != null && !request.interests().isBlank())
                ? request.interests() : "Sightseeing, Local Food, Culture";

        String prompt = """
                Create a %d-day structured travel itinerary for %s for %d traveler(s).
                Total budget: INR %s. Interests: %s. Dates: %s to %s.
                Return ONLY a valid JSON array (no markdown, no explanation) matching this exact schema:
                [
                  {
                    "dayNumber": 1,
                    "estimatedCost": 2500.00,
                    "activities": [
                      {
                        "timeSlot": "09:00 AM - 12:00 PM",
                        "placeName": "Spot Name",
                        "category": "Heritage",
                        "description": "Short 1-2 sentence description.",
                        "estimatedCost": 500.00,
                        "latitude": 26.9855,
                        "longitude": 75.8513
                      }
                    ]
                  }
                ]
                Include 3 activities per day (Morning, Afternoon, Evening) with realistic INR costs and coordinates.
                """.formatted(
                totalDays,
                request.destination(),
                travelers,
                request.budget().toPlainString(),
                interests,
                request.startDate(),
                request.endDate()
        );

        String rawResponse = CompletableFuture.supplyAsync(() ->
                chatClient.prompt()
                        .user(prompt)
                        .call()
                        .content()
        ).get(timeoutSeconds, TimeUnit.SECONDS);

        if (rawResponse == null || rawResponse.isBlank()) {
            throw new IllegalStateException("Empty response from Gemini AI");
        }

        String cleanedJson = stripMarkdownFences(rawResponse);
        List<AiDayPayload> parsed = objectMapper.readValue(cleanedJson, new TypeReference<>() {});
        if (parsed.isEmpty()) {
            throw new IllegalStateException("Gemini AI returned zero itinerary days");
        }

        return parsed.stream()
                .map(d -> new ItineraryDayDto(
                        null,
                        d.dayNumber(),
                        d.estimatedCost() != null ? d.estimatedCost() : BigDecimal.ZERO,
                        d.activities() != null ? d.activities() : List.of()
                ))
                .toList();
    }

    private String stripMarkdownFences(String raw) {
        String trimmed = raw.trim();
        if (trimmed.startsWith("```")) {
            int firstNewline = trimmed.indexOf('\n');
            if (firstNewline > 0) {
                trimmed = trimmed.substring(firstNewline + 1);
            }
            if (trimmed.endsWith("```")) {
                trimmed = trimmed.substring(0, trimmed.length() - 3);
            }
        }
        return trimmed.trim();
    }

    private record AiDayPayload(
            Integer dayNumber,
            BigDecimal estimatedCost,
            List<ActivityItemDto> activities
    ) {}
}
