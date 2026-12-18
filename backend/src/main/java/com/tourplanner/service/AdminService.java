package com.tourplanner.service;

import com.tourplanner.dto.AdminDtos.*;
import com.tourplanner.dto.PaymentDtos.PaymentResponse;
import com.tourplanner.exception.BadRequestException;
import com.tourplanner.model.FinancialLedger;
import com.tourplanner.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.*;

@Service
@RequiredArgsConstructor
public class AdminService {

    private final UserRepository userRepository;
    private final TourRequestRepository tourRequestRepository;
    private final LocationLogRepository locationLogRepository;
    private final PaymentRepository paymentRepository;
    private final FinancialLedgerRepository financialLedgerRepository;
    private final ActivityLogRepository activityLogRepository;
    private final PaymentService paymentService;

    public AdminOverviewResponse getOverview() {
        List<FinancialLedger> ledger = financialLedgerRepository.findAll();
        BigDecimal income = sumByType(ledger, FinancialLedger.EntryType.INCOME);
        BigDecimal expenses = sumByType(ledger, FinancialLedger.EntryType.EXPENSE);

        return new AdminOverviewResponse(
                userRepository.count(),
                tourRequestRepository.count(),
                locationLogRepository.count(),
                paymentRepository.count(),
                income,
                expenses,
                income.subtract(expenses)
        );
    }

    public List<UserActivityReportDto> getUserReports() {
        return userRepository.findAll().stream()
                .map(u -> new UserActivityReportDto(
                        u.getId(),
                        u.getName(),
                        u.getEmail(),
                        u.getRole().name(),
                        u.getSubscriptionStatus().name(),
                        tourRequestRepository.countByUserId(u.getId()),
                        locationLogRepository.countByTourRequestUserId(u.getId()),
                        u.getCreatedAt()
                ))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<ActivityLogDto> getRecentActivityLogs() {
        return activityLogRepository.findTop100ByOrderByCreatedAtDesc().stream()
                .map(log -> new ActivityLogDto(
                        log.getId(),
                        log.getUser() != null ? log.getUser().getId() : null,
                        log.getUser() != null ? log.getUser().getEmail() : "anonymous",
                        log.getAction(),
                        log.getEndpoint(),
                        log.getMetadata(),
                        log.getCreatedAt()
                ))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<PaymentResponse> getAllPayments() {
        return paymentRepository.findAllByOrderByCreatedAtDesc().stream()
                .map(paymentService::toResponse)
                .toList();
    }

    @Transactional
    public LedgerEntryResponse addLedgerEntry(LedgerEntryRequest request) {
        FinancialLedger.EntryType type;
        try {
            type = FinancialLedger.EntryType.valueOf(request.entryType().toUpperCase());
        } catch (IllegalArgumentException ex) {
            throw new BadRequestException("entryType must be INCOME or EXPENSE");
        }

        FinancialLedger entry = FinancialLedger.builder()
                .entryType(type)
                .category(request.category().trim().toUpperCase())
                .amount(request.amount())
                .description(request.description().trim())
                .entryDate(request.entryDate() != null ? request.entryDate() : LocalDate.now())
                .build();

        FinancialLedger saved = financialLedgerRepository.save(entry);
        return toLedgerResponse(saved);
    }

    public BalanceSheetResponse getBalanceSheet() {
        List<FinancialLedger> entries = financialLedgerRepository.findAllByOrderByEntryDateDescIdDesc();
        BigDecimal totalIncome = sumByType(entries, FinancialLedger.EntryType.INCOME);
        BigDecimal totalExpenses = sumByType(entries, FinancialLedger.EntryType.EXPENSE);

        Map<String, CategoryBreakdownDto> catMap = new LinkedHashMap<>();
        Map<LocalDate, BigDecimal[]> dailyMap = new TreeMap<>();

        for (FinancialLedger e : entries) {
            String key = e.getEntryType().name() + ":" + e.getCategory();
            catMap.merge(key,
                    new CategoryBreakdownDto(e.getCategory(), e.getEntryType().name(), e.getAmount()),
                    (a, b) -> new CategoryBreakdownDto(a.category(), a.entryType(), a.total().add(b.total()))
            );

            dailyMap.computeIfAbsent(e.getEntryDate(), d -> new BigDecimal[]{BigDecimal.ZERO, BigDecimal.ZERO});
            BigDecimal[] pair = dailyMap.get(e.getEntryDate());
            if (e.getEntryType() == FinancialLedger.EntryType.INCOME) {
                pair[0] = pair[0].add(e.getAmount());
            } else {
                pair[1] = pair[1].add(e.getAmount());
            }
        }

        List<DailyFinancialDto> dailySeries = dailyMap.entrySet().stream()
                .map(en -> new DailyFinancialDto(en.getKey(), en.getValue()[0], en.getValue()[1]))
                .toList();

        return new BalanceSheetResponse(
                totalIncome,
                totalExpenses,
                totalIncome.subtract(totalExpenses),
                new ArrayList<>(catMap.values()),
                dailySeries,
                entries.stream().map(this::toLedgerResponse).toList()
        );
    }

    private BigDecimal sumByType(List<FinancialLedger> entries, FinancialLedger.EntryType type) {
        return entries.stream()
                .filter(e -> e.getEntryType() == type)
                .map(FinancialLedger::getAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    private LedgerEntryResponse toLedgerResponse(FinancialLedger e) {
        return new LedgerEntryResponse(
                e.getId(),
                e.getEntryType().name(),
                e.getCategory(),
                e.getAmount(),
                e.getDescription(),
                e.getEntryDate()
        );
    }
}
