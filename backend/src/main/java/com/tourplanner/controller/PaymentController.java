package com.tourplanner.controller;

import com.tourplanner.dto.PaymentDtos.*;
import com.tourplanner.security.UserPrincipal;
import com.tourplanner.service.PaymentService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/payments")
@RequiredArgsConstructor
public class PaymentController {

    private final PaymentService paymentService;

    @PostMapping("/create-order")
    public ResponseEntity<CreateOrderResponse> createOrder(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody CreateOrderRequest request) {
        return ResponseEntity.ok(paymentService.createOrder(principal.getId(), request));
    }

    @PostMapping("/verify")
    public ResponseEntity<PaymentResponse> verifyPayment(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody VerifyPaymentRequest request) {
        return ResponseEntity.ok(paymentService.verifyPayment(principal.getId(), request));
    }

    @PostMapping("/webhook")
    public ResponseEntity<PaymentResponse> webhook(
            @RequestHeader(value = "X-Razorpay-Signature", required = false) String signature,
            @RequestBody RazorpayWebhookPayload payload) {
        return ResponseEntity.ok(paymentService.handleWebhook(signature, payload));
    }

    @GetMapping("/my")
    public ResponseEntity<List<PaymentResponse>> myPayments(@AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(paymentService.getUserPayments(principal.getId()));
    }
}
