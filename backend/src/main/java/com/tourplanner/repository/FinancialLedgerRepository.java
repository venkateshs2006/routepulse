package com.tourplanner.repository;

import com.tourplanner.model.FinancialLedger;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface FinancialLedgerRepository extends JpaRepository<FinancialLedger, Long> {
    List<FinancialLedger> findAllByOrderByEntryDateDescIdDesc();
}
