package com.tourplanner.controller;

import com.tourplanner.dto.TrackingDtos.LocationLogResponse;
import com.tourplanner.dto.TrackingDtos.LocationUpdateRequest;
import com.tourplanner.model.User;
import com.tourplanner.security.UserPrincipal;
import com.tourplanner.service.LocationTrackingService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class TrackingController {

    private final LocationTrackingService locationTrackingService;

    @PostMapping("/tours/{tourId}/location")
    public ResponseEntity<LocationLogResponse> logLocation(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long tourId,
            @Valid @RequestBody LocationUpdateRequest request) {
        return ResponseEntity.ok(locationTrackingService.logLocation(principal.getId(), tourId, request));
    }

    @GetMapping("/tours/{tourId}/locations")
    public ResponseEntity<List<LocationLogResponse>> getLocations(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long tourId) {
        boolean isAdmin = principal.getRole() == User.Role.ROLE_ADMIN;
        return ResponseEntity.ok(locationTrackingService.getLocations(principal.getId(), isAdmin, tourId));
    }

    @GetMapping("/tracking/my")
    public ResponseEntity<List<LocationLogResponse>> getMyLocations(
            @AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(locationTrackingService.getMyLocations(principal.getId()));
    }
}
