package com.tourplanner.service;

import com.tourplanner.dto.AuthDtos.*;
import com.tourplanner.exception.BadRequestException;
import com.tourplanner.exception.ResourceNotFoundException;
import com.tourplanner.model.User;
import com.tourplanner.repository.UserRepository;
import com.tourplanner.security.JwtService;
import com.tourplanner.security.UserPrincipal;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final AuthenticationManager authenticationManager;
    private final ActivityLogService activityLogService;

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        if (userRepository.existsByEmailIgnoreCase(request.email())) {
            throw new BadRequestException("An account with this email already exists");
        }

        User user = User.builder()
                .name(request.name().trim())
                .email(request.email().trim().toLowerCase())
                .passwordHash(passwordEncoder.encode(request.password()))
                .role(User.Role.ROLE_USER)
                .subscriptionStatus(User.SubscriptionStatus.FREE)
                .authProvider(User.AuthProvider.LOCAL)
                .build();

        User saved = userRepository.save(user);
        UserPrincipal principal = new UserPrincipal(saved);
        String token = jwtService.generateToken(principal);

        activityLogService.log(saved.getId(), "USER_REGISTERED", "/api/auth/register",
                "provider=LOCAL");

        return new AuthResponse(token, "Bearer", toSummary(saved));
    }

    public AuthResponse login(LoginRequest request) {
        authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(request.email().trim().toLowerCase(), request.password())
        );

        User user = userRepository.findByEmailIgnoreCase(request.email().trim())
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        UserPrincipal principal = new UserPrincipal(user);
        String token = jwtService.generateToken(principal);

        activityLogService.log(user.getId(), "USER_LOGIN", "/api/auth/login",
                "role=" + user.getRole().name());

        return new AuthResponse(token, "Bearer", toSummary(user));
    }

    public UserSummaryDto getCurrentUser(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        return toSummary(user);
    }

    public UserSummaryDto toSummary(User user) {
        return new UserSummaryDto(
                user.getId(),
                user.getName(),
                user.getEmail(),
                user.getRole().name(),
                user.getSubscriptionStatus().name(),
                user.getAuthProvider().name(),
                user.getCreatedAt()
        );
    }
}
