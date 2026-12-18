package com.tourplanner;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.tourplanner.dto.AuthDtos.LoginRequest;
import com.tourplanner.dto.AuthDtos.RegisterRequest;
import com.tourplanner.dto.PaymentDtos.CreateOrderRequest;
import com.tourplanner.dto.PaymentDtos.VerifyPaymentRequest;
import com.tourplanner.dto.PlaceReviewDtos.CreateReviewRequest;
import com.tourplanner.dto.TourDtos.TourPlanRequest;
import com.tourplanner.dto.TrackingDtos.LocationUpdateRequest;
import com.tourplanner.model.TouristPlace;
import com.tourplanner.model.User;
import com.tourplanner.repository.TouristPlaceRepository;
import com.tourplanner.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.math.BigDecimal;
import java.time.LocalDate;

import static org.hamcrest.Matchers.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
class TourPlannerApplicationTests {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private TouristPlaceRepository touristPlaceRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @BeforeEach
    void setupSeed() {
        if (touristPlaceRepository.count() == 0) {
            touristPlaceRepository.save(TouristPlace.builder()
                    .name("Amber Fort")
                    .city("Jaipur")
                    .category("Heritage")
                    .description("Hilltop Rajput fort")
                    .avgCost(new BigDecimal("550.00"))
                    .bestTimeToVisit("08:00 AM - 11:30 AM")
                    .latitude(26.9855)
                    .longitude(75.8513)
                    .isFallbackDefault(true)
                    .build());
        }
        if (userRepository.findByEmailIgnoreCase("admin@test.ai").isEmpty()) {
            userRepository.save(User.builder()
                    .name("Test Admin")
                    .email("admin@test.ai")
                    .passwordHash(passwordEncoder.encode("Admin@123"))
                    .role(User.Role.ROLE_ADMIN)
                    .subscriptionStatus(User.SubscriptionStatus.ACTIVE_PRO)
                    .build());
        }
    }

    @Test
    void fullEndToEndFlowWorksWithFallbackPaymentTrackingAndAdmin() throws Exception {
        // 1. Register user
        RegisterRequest registerReq = new RegisterRequest("Test User", "traveler@test.ai", "Pass@123");
        MvcResult regRes = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(registerReq)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token", notNullValue()))
                .andReturn();

        String userToken = objectMapper.readTree(regRes.getResponse().getContentAsString())
                .get("token").asText();

        // 2. Plan tour (triggers rule-based fallback since Gemini key is unconfigured)
        TourPlanRequest planReq = new TourPlanRequest(
                "Jaipur",
                LocalDate.now().plusDays(1),
                LocalDate.now().plusDays(2),
                new BigDecimal("10000"),
                2,
                "Heritage, Food"
        );
        MvcResult tourRes = mockMvc.perform(post("/api/tours/plan")
                        .header("Authorization", "Bearer " + userToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(planReq)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.generationSource", is("FALLBACK_RULE_BASED")))
                .andExpect(jsonPath("$.paymentStatus", is("PENDING")))
                .andExpect(jsonPath("$.days", hasSize(2)))
                .andReturn();

        long tourId = objectMapper.readTree(tourRes.getResponse().getContentAsString())
                .get("id").asLong();

        // 3. Create & verify Razorpay mock payment
        CreateOrderRequest orderReq = new CreateOrderRequest("PER_TOUR", tourId, "UPI");
        MvcResult orderRes = mockMvc.perform(post("/api/payments/create-order")
                        .header("Authorization", "Bearer " + userToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(orderReq)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.razorpayOrderId", startsWith("order_")))
                .andReturn();

        String orderId = objectMapper.readTree(orderRes.getResponse().getContentAsString())
                .get("razorpayOrderId").asText();

        VerifyPaymentRequest verifyReq = new VerifyPaymentRequest(orderId, "pay_mock_123", "sig_mock");
        mockMvc.perform(post("/api/payments/verify")
                        .header("Authorization", "Bearer " + userToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(verifyReq)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status", is("SUCCESS")));

        // 4. Log real-time location & verify alert generated
        LocationUpdateRequest locReq = new LocationUpdateRequest(26.9850, 75.8510, 1, false, "CHECK_IN");
        mockMvc.perform(post("/api/tours/" + tourId + "/location")
                        .header("Authorization", "Bearer " + userToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(locReq)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.alertGenerated", containsString("Amber Fort")));

        mockMvc.perform(get("/api/tracking/my")
                        .header("Authorization", "Bearer " + userToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].destination", is("Jaipur")))
                .andExpect(jsonPath("$[0].alertGenerated", containsString("[CHECK_IN]")));

        // 4.5 Create and list place reviews (verifies open-in-view=false does not fail)
        Long placeId = touristPlaceRepository.findAll().get(0).getId();
        CreateReviewRequest reviewReq = new CreateReviewRequest(placeId, 5, "Awesome fort!");
        mockMvc.perform(post("/api/reviews")
                        .header("Authorization", "Bearer " + userToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(reviewReq)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.placeName", containsString("Amber Fort")))
                .andExpect(jsonPath("$.rating", is(5)));

        mockMvc.perform(get("/api/reviews")
                        .header("Authorization", "Bearer " + userToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].comment", is("Awesome fort!")));

        mockMvc.perform(get("/api/places"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].reviewCount", greaterThanOrEqualTo(1)));

        // 5. Regular user cannot access /api/admin/overview
        mockMvc.perform(get("/api/admin/overview")
                        .header("Authorization", "Bearer " + userToken))
                .andExpect(status().isForbidden());

        // 6. Admin login & access /api/admin/balance-sheet
        MvcResult adminLogin = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new LoginRequest("admin@test.ai", "Admin@123"))))
                .andExpect(status().isOk())
                .andReturn();

        String adminToken = objectMapper.readTree(adminLogin.getResponse().getContentAsString())
                .get("token").asText();

        mockMvc.perform(get("/api/admin/balance-sheet")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalIncome", greaterThan(0.0)));
    }
}
