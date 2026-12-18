package com.tourplanner.service;

import com.tourplanner.model.ActivityLog;
import com.tourplanner.model.User;
import com.tourplanner.repository.ActivityLogRepository;
import com.tourplanner.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
@Slf4j
public class ActivityLogService {

    private final ActivityLogRepository activityLogRepository;
    private final UserRepository userRepository;

    public void log(Long userId, String action, String endpoint, String metadata) {
        try {
            User user = userId != null ? userRepository.findById(userId).orElse(null) : null;
            ActivityLog entry = ActivityLog.builder()
                    .user(user)
                    .action(action)
                    .endpoint(endpoint)
                    .metadata(metadata)
                    .build();
            activityLogRepository.save(entry);
        } catch (Exception ex) {
            log.warn("Failed to persist activity log for action {}: {}", action, ex.getMessage());
        }
    }
}
