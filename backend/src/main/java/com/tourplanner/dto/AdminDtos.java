package com.tourplanner.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.List;

public final class AdminDtos {

    private AdminDtos() {}

    public record AdminOverviewResponse(
            long totalUsers,
            long totalTours,
            long totalLocationsLogged,
            long totalPayments,
            BigDecimal totalIncome,
            BigDecimal totalExpenses,
            BigDecimal netProfit
    ) {}

    public record UserActivityReportDto(
            Long id,
            String name,
            String email,
            String role,
            String subscriptionStatus,
            long tourCount,
            long locationCheckinsCount,
            OffsetDateTime createdAt
    ) {}

    public record ActivityLogDto(
            Long id,
            Long userId,
            String userEmail,
            String action,
            String endpoint,
            String metadata,
            OffsetDateTime createdAt
    ) {}

    public record LedgerEntryRequest(
            @NotBlank(message = "Entry type is required (INCOME or EXPENSE)")
            String entryType,

            @NotBlank(message = "Category is required")
            String category,

            @NotNull(message = "Amount is required")
            @DecimalMin(value = "0.01", message = "Amount must be positive")
            BigDecimal amount,

            @NotBlank(message = "Description is required")
            String description,

            LocalDate entryDate
    ) {}

    public record LedgerEntryResponse(
            Long id,
            String entryType,
            String category,
            BigDecimal amount,
            String description,
            LocalDate entryDate
    ) {}

    public record CategoryBreakdownDto(
            String category,
            String entryType,
            BigDecimal total
    ) {}

    public record DailyFinancialDto(
            LocalDate date,
            BigDecimal income,
            BigDecimal expense
    ) {}

    public record BalanceSheetResponse(
            BigDecimal totalIncome,
            BigDecimal totalExpenses,
            BigDecimal netProfit,
            List<CategoryBreakdownDto> categoryBreakdown,
            List<DailyFinancialDto> dailySeries,
            List<LedgerEntryResponse> entries
    ) {}
}
