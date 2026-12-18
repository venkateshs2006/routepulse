package com.tourplanner.config;

import com.tourplanner.model.TouristPlace;
import com.tourplanner.model.User;
import com.tourplanner.repository.TouristPlaceRepository;
import com.tourplanner.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.util.List;

@Component
@RequiredArgsConstructor
@Slf4j
public class DataSeeder implements CommandLineRunner {

    private final TouristPlaceRepository touristPlaceRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Override
    public void run(String... args) {
        if (userRepository.count() == 0) {
            userRepository.saveAll(List.of(
                    User.builder()
                            .name("System Admin")
                            .email("admin@tourplanner.ai")
                            .passwordHash(passwordEncoder.encode("Admin@123"))
                            .role(User.Role.ROLE_ADMIN)
                            .subscriptionStatus(User.SubscriptionStatus.ACTIVE_PRO)
                            .build(),
                    User.builder()
                            .name("Arjun Mehta")
                            .email("arjun@traveler.in")
                            .passwordHash(passwordEncoder.encode("User@123"))
                            .role(User.Role.ROLE_USER)
                            .subscriptionStatus(User.SubscriptionStatus.FREE)
                            .build()
            ));
            log.info("Seeded default admin and traveler users.");
        }

        if (touristPlaceRepository.count() == 0) {
            touristPlaceRepository.saveAll(List.of(
                    place("Amber Fort & Palace", "Jaipur", "Heritage",
                            "Majestic hilltop Rajput fort overlooking Maota Lake with Sheesh Mahal.",
                            "550.00", "08:00 AM - 11:30 AM", 26.9855, 75.8513),
                    place("Hawa Mahal", "Jaipur", "Heritage",
                            "Iconic five-story pink sandstone palace with 953 jharokha lattice windows.",
                            "200.00", "09:00 AM - 11:00 AM", 26.9239, 75.8267),
                    place("Baga & Calangute Beach", "Goa", "Nature",
                            "Lively North Goa coastline known for water sports and sunset shacks.",
                            "600.00", "04:00 PM - 07:30 PM", 15.5553, 73.7517),
                    place("Fort Aguada", "Goa", "Heritage",
                            "17th-century Portuguese sea fort and lighthouse overlooking the Arabian Sea.",
                            "150.00", "09:30 AM - 12:00 PM", 15.4920, 73.7737),
                    place("Solang Valley", "Manali", "Adventure",
                            "Alpine valley famous for paragliding, zorbing, and Himalayan views.",
                            "1200.00", "09:00 AM - 03:00 PM", 32.3161, 77.1570),
                    place("Lalbagh Botanical Garden", "Bengaluru", "Nature",
                            "Historic 240-acre botanical garden featuring a Victorian glasshouse.",
                            "100.00", "07:00 AM - 10:00 AM", 12.9507, 77.5848)
            ));
            log.info("Seeded default fallback tourist places.");
        }
    }

    private TouristPlace place(String name, String city, String category, String description,
                               String avgCost, String bestTime, double lat, double lng) {
        return TouristPlace.builder()
                .name(name)
                .city(city)
                .category(category)
                .description(description)
                .avgCost(new BigDecimal(avgCost))
                .bestTimeToVisit(bestTime)
                .latitude(lat)
                .longitude(lng)
                .isFallbackDefault(true)
                .build();
    }
}
