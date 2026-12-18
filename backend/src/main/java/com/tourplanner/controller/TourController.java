package com.tourplanner.controller;

import com.tourplanner.dto.TourDtos.*;
import com.tourplanner.model.User;
import com.tourplanner.security.UserPrincipal;
import com.tourplanner.service.TourPlanningService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/tours")
@RequiredArgsConstructor
public class TourController {

    private final TourPlanningService tourPlanningService;

    @PostMapping("/plan")
    public ResponseEntity<TourPlanResponse> planTour(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody TourPlanRequest request) {
        return ResponseEntity.ok(tourPlanningService.createTourPlan(principal.getId(), request));
    }

    @GetMapping
    public ResponseEntity<List<TourPlanResponse>> getMyTours(@AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(tourPlanningService.getUserTours(principal.getId()));
    }

    @GetMapping("/{id}")
    public ResponseEntity<TourPlanResponse> getTour(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id) {
        boolean isAdmin = principal.getRole() == User.Role.ROLE_ADMIN;
        return ResponseEntity.ok(tourPlanningService.getTourById(principal.getId(), isAdmin, id));
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<TourPlanResponse> updateStatus(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id,
            @Valid @RequestBody UpdateTourStatusRequest request) {
        return ResponseEntity.ok(tourPlanningService.updateStatus(principal.getId(), id, request));
    }
}
