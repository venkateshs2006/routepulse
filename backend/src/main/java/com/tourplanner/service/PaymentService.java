package com.tourplanner.service;

import com.tourplanner.dto.PaymentDtos.*;
import com.tourplanner.exception.BadRequestException;
import com.tourplanner.exception.ResourceNotFoundException;
import com.tourplanner.exception.UnauthorizedException;
import com.tourplanner.model.FinancialLedger;
import com.tourplanner.model.Payment;
import com.tourplanner.model.TourRequest;
import com.tourplanner.model.User;
import com.tourplanner.repository.FinancialLedgerRepository;
import com.tourplanner.repository.PaymentRepository;
import com.tourplanner.repository.TourRequestRepository;
import com.tourplanner.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.util.HexFormat;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Slf4j
public class PaymentService {

    private final PaymentRepository paymentRepository;
    private final TourRequestRepository tourRequestRepository;
    private final UserRepository userRepository;
    private final FinancialLedgerRepository financialLedgerRepository;
    private final ActivityLogService activityLogService;

    @Value("${app.razorpay.key-id}")
    private String razorpayKeyId;

    @Value("${app.razorpay.key-secret}")
    private String razorpayKeySecret;

    @Value("${app.razorpay.webhook-secret}")
    private String webhookSecret;

    @Value("${app.razorpay.per-tour-price:499.00}")
    private BigDecimal perTourPrice;

    @Value("${app.razorpay.subscription-price:1499.00}")
    private BigDecimal subscriptionPrice;

    @Value("${app.razorpay.mock-mode:true}")
    private boolean mockMode;

    @Transactional
    public CreateOrderResponse createOrder(Long userId, CreateOrderRequest request) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        Payment.PaymentType type;
        try {
            type = Payment.PaymentType.valueOf(request.type().toUpperCase());
        } catch (IllegalArgumentException ex) {
            throw new BadRequestException("Invalid payment type. Use PER_TOUR or SUBSCRIPTION.");
        }

        TourRequest tour = null;
        BigDecimal amount;
        if (type == Payment.PaymentType.PER_TOUR) {
            if (request.tourRequestId() == null) {
                throw new BadRequestException("tourRequestId is required for PER_TOUR payments");
            }
            tour = tourRequestRepository.findById(request.tourRequestId())
                    .orElseThrow(() -> new ResourceNotFoundException("Tour not found"));
            if (!tour.getUser().getId().equals(userId)) {
                throw new UnauthorizedException("You do not own this tour");
            }
            if (tour.getPaymentStatus() == TourRequest.PaymentStatus.PAID) {
                throw new BadRequestException("This tour is already paid");
            }
            amount = perTourPrice;
        } else {
            amount = subscriptionPrice;
        }

        String orderId = "order_" + UUID.randomUUID().toString().replace("-", "").substring(0, 16);
        String method = (request.paymentMethod() != null && !request.paymentMethod().isBlank())
                ? request.paymentMethod().toUpperCase() : "UPI";

        Payment payment = Payment.builder()
                .user(user)
                .tourRequest(tour)
                .amount(amount)
                .type(type)
                .gatewayRefId(orderId)
                .paymentMethod(method)
                .status(Payment.PaymentRecordStatus.CREATED)
                .build();

        Payment saved = paymentRepository.save(payment);

        activityLogService.log(userId, "PAYMENT_ORDER_CREATED", "/api/payments/create-order",
                "orderId=" + orderId + ", type=" + type + ", amount=" + amount);

        return new CreateOrderResponse(
                saved.getId(),
                orderId,
                razorpayKeyId,
                amount,
                "INR",
                type.name(),
                mockMode
        );
    }

    @Transactional
    public PaymentResponse verifyPayment(Long userId, VerifyPaymentRequest request) {
        Payment payment = paymentRepository.findByGatewayRefId(request.razorpayOrderId())
                .orElseThrow(() -> new ResourceNotFoundException("Payment order not found"));

        if (!payment.getUser().getId().equals(userId)) {
            throw new UnauthorizedException("Unauthorized payment verification");
        }

        if (!mockMode) {
            String payload = request.razorpayOrderId() + "|" + request.razorpayPaymentId();
            String expectedSignature = hmacSha256(payload, razorpayKeySecret);
            if (!expectedSignature.equals(request.razorpaySignature())) {
                payment.setStatus(Payment.PaymentRecordStatus.FAILED);
                paymentRepository.save(payment);
                throw new BadRequestException("Invalid Razorpay signature");
            }
        }

        return markPaymentSuccess(payment, request.razorpayPaymentId());
    }

    @Transactional
    public PaymentResponse handleWebhook(String signature, RazorpayWebhookPayload payload) {
        if (!mockMode && (signature == null || !signature.equals(webhookSecret))) {
            throw new UnauthorizedException("Invalid webhook signature");
        }

        Payment payment = paymentRepository.findByGatewayRefId(payload.orderId())
                .orElseThrow(() -> new ResourceNotFoundException("Order not found for webhook"));

        if ("payment.captured".equalsIgnoreCase(payload.event()) || "SUCCESS".equalsIgnoreCase(payload.status())) {
            return markPaymentSuccess(payment, payload.paymentId());
        } else {
            payment.setStatus(Payment.PaymentRecordStatus.FAILED);
            return toResponse(paymentRepository.save(payment));
        }
    }

    @Transactional(readOnly = true)
    public List<PaymentResponse> getUserPayments(Long userId) {
        return paymentRepository.findByUserIdOrderByCreatedAtDesc(userId)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    private PaymentResponse markPaymentSuccess(Payment payment, String paymentRefId) {
        if (payment.getStatus() == Payment.PaymentRecordStatus.SUCCESS) {
            return toResponse(payment);
        }

        payment.setStatus(Payment.PaymentRecordStatus.SUCCESS);
        Payment saved = paymentRepository.save(payment);

        if (payment.getType() == Payment.PaymentType.PER_TOUR && payment.getTourRequest() != null) {
            TourRequest tour = payment.getTourRequest();
            tour.setPaymentStatus(TourRequest.PaymentStatus.PAID);
            tourRequestRepository.save(tour);
        } else if (payment.getType() == Payment.PaymentType.SUBSCRIPTION) {
            User user = payment.getUser();
            user.setSubscriptionStatus(User.SubscriptionStatus.ACTIVE_PRO);
            userRepository.save(user);

            // Unlock existing pending tours for the new Pro subscriber
            List<TourRequest> userTours = tourRequestRepository.findByUserIdOrderByCreatedAtDesc(user.getId());
            for (TourRequest t : userTours) {
                if (t.getPaymentStatus() == TourRequest.PaymentStatus.PENDING) {
                    t.setPaymentStatus(TourRequest.PaymentStatus.UNLOCKED_BY_SUBSCRIPTION);
                    tourRequestRepository.save(t);
                }
            }
        }

        String category = payment.getType() == Payment.PaymentType.PER_TOUR
                ? "TOUR_PLAN_FEE" : "SUBSCRIPTION_FEE";
        String desc = payment.getType() == Payment.PaymentType.PER_TOUR && payment.getTourRequest() != null
                ? "Per-tour unlock (" + payment.getPaymentMethod() + ") - " + payment.getTourRequest().getDestination()
                : "Pro Traveler Subscription (" + payment.getPaymentMethod() + ") - " + payment.getUser().getName();

        financialLedgerRepository.save(FinancialLedger.builder()
                .entryType(FinancialLedger.EntryType.INCOME)
                .category(category)
                .amount(payment.getAmount())
                .description(desc + " [ref:" + paymentRefId + "]")
                .entryDate(LocalDate.now())
                .build());

        activityLogService.log(payment.getUser().getId(), "PAYMENT_SUCCESS", "/api/payments/verify",
                "type=" + payment.getType() + ", amount=" + payment.getAmount() + ", ref=" + paymentRefId);

        return toResponse(saved);
    }

    public PaymentResponse toResponse(Payment p) {
        return new PaymentResponse(
                p.getId(),
                p.getUser().getId(),
                p.getUser().getName(),
                p.getUser().getEmail(),
                p.getTourRequest() != null ? p.getTourRequest().getId() : null,
                p.getAmount(),
                p.getType().name(),
                p.getGatewayRefId(),
                p.getPaymentMethod(),
                p.getStatus().name(),
                p.getCreatedAt()
        );
    }

    private String hmacSha256(String data, String secret) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            byte[] hash = mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(hash);
        } catch (Exception ex) {
            throw new IllegalStateException("HMAC calculation failed", ex);
        }
    }
}
