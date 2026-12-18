package com.tourplanner.controller;

import com.tourplanner.dto.PlaceReviewDtos.*;
import com.tourplanner.security.UserPrincipal;
import com.tourplanner.service.PlaceReviewService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class PlaceController {

    private final PlaceReviewService placeReviewService;

    @GetMapping("/places")
    public ResponseEntity<List<TouristPlaceDto>> listPlaces(@RequestParam(required = false) String city) {
        return ResponseEntity.ok(placeReviewService.listPlaces(city));
    }

    @GetMapping("/places/{id}/reviews")
    public ResponseEntity<List<ReviewResponse>> getPlaceReviews(@PathVariable Long id) {
        return ResponseEntity.ok(placeReviewService.getReviewsForPlace(id));
    }

    @GetMapping("/reviews")
    public ResponseEntity<List<ReviewResponse>> getAllReviews() {
        return ResponseEntity.ok(placeReviewService.getAllReviews());
    }

    @PostMapping("/reviews")
    public ResponseEntity<ReviewResponse> createReview(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody CreateReviewRequest request) {
        return ResponseEntity.ok(placeReviewService.createReview(principal.getId(), request));
    }
}
