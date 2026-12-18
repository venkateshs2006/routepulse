package com.tourplanner.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;
import java.time.OffsetDateTime;

public final class PaymentDtos {

    private PaymentDtos() {}

    public record CreateOrderRequest(
            @NotNull(message = "Payment type is required")
            String type, // PER_TOUR or SUBSCRIPTION

            Long tourRequestId,
            String paymentMethod // UPI, GPAY, PHONEPE, CARD
    ) {}

    public record CreateOrderResponse(
            Long paymentId,
            String razorpayOrderId,
            String razorpayKeyId,
            BigDecimal amount,
            String currency,
            String type,
            boolean mockMode
    ) {}

    public record VerifyPaymentRequest(
            @NotBlank(message = "Order ID is required")
            String razorpayOrderId,

            @NotBlank(message = "Payment ID is required")
            String razorpayPaymentId,

            @NotBlank(message = "Signature is required")
            String razorpaySignature
    ) {}

    public record PaymentResponse(
            Long id,
            Long userId,
            String userName,
            String userEmail,
            Long tourRequestId,
            BigDecimal amount,
            String type,
            String gatewayRefId,
            String paymentMethod,
            String status,
            OffsetDateTime createdAt
    ) {}

    public record RazorpayWebhookPayload(
            String event,
            String orderId,
            String paymentId,
            String status
    ) {}
}
