package com.tourplanner.controller;

import com.tourplanner.dto.AdminDtos.*;
import com.tourplanner.dto.PaymentDtos.PaymentResponse;
import com.tourplanner.service.AdminService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('ADMIN')")
@RequiredArgsConstructor
public class AdminController {

    private final AdminService adminService;

    @GetMapping("/overview")
    public ResponseEntity<AdminOverviewResponse> getOverview() {
        return ResponseEntity.ok(adminService.getOverview());
    }

    @GetMapping("/users")
    public ResponseEntity<List<UserActivityReportDto>> getUsers() {
        return ResponseEntity.ok(adminService.getUserReports());
    }

    @GetMapping("/activity-logs")
    public ResponseEntity<List<ActivityLogDto>> getActivityLogs() {
        return ResponseEntity.ok(adminService.getRecentActivityLogs());
    }

    @GetMapping("/payments")
    public ResponseEntity<List<PaymentResponse>> getPayments() {
        return ResponseEntity.ok(adminService.getAllPayments());
    }

    @GetMapping("/balance-sheet")
    public ResponseEntity<BalanceSheetResponse> getBalanceSheet() {
        return ResponseEntity.ok(adminService.getBalanceSheet());
    }

    @PostMapping("/ledger")
    public ResponseEntity<LedgerEntryResponse> addLedgerEntry(@Valid @RequestBody LedgerEntryRequest request) {
        return ResponseEntity.ok(adminService.addLedgerEntry(request));
    }
}
