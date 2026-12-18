package com.tourplanner.service;

import com.tourplanner.dto.PlaceReviewDtos.*;
import com.tourplanner.exception.ResourceNotFoundException;
import com.tourplanner.model.Review;
import com.tourplanner.model.TouristPlace;
import com.tourplanner.model.User;
import com.tourplanner.repository.ReviewRepository;
import com.tourplanner.repository.TouristPlaceRepository;
import com.tourplanner.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class PlaceReviewService {

    private final TouristPlaceRepository touristPlaceRepository;
    private final ReviewRepository reviewRepository;
    private final UserRepository userRepository;
    private final ActivityLogService activityLogService;

    @Transactional(readOnly = true)
    public List<TouristPlaceDto> listPlaces(String city) {
        List<TouristPlace> places = (city != null && !city.isBlank())
                ? touristPlaceRepository.findByCityContainingIgnoreCase(city.trim())
                : touristPlaceRepository.findAll();

        return places.stream().map(this::toPlaceDto).toList();
    }

    @Transactional(readOnly = true)
    public List<ReviewResponse> getReviewsForPlace(Long placeId) {
        return reviewRepository.findByPlaceIdOrderByCreatedAtDesc(placeId)
                .stream()
                .map(this::toReviewResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<ReviewResponse> getAllReviews() {
        return reviewRepository.findAllByOrderByCreatedAtDesc()
                .stream()
                .map(this::toReviewResponse)
                .toList();
    }

    @Transactional
    public ReviewResponse createReview(Long userId, CreateReviewRequest request) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        TouristPlace place = touristPlaceRepository.findById(request.placeId())
                .orElseThrow(() -> new ResourceNotFoundException("Tourist place not found"));

        Review review = Review.builder()
                .user(user)
                .place(place)
                .rating(request.rating())
                .comment(request.comment())
                .build();

        Review saved = reviewRepository.saveAndFlush(review);

        activityLogService.log(userId, "REVIEW_CREATED", "/api/reviews",
                "placeId=" + place.getId() + ", rating=" + request.rating());

        return toReviewResponse(saved);
    }

    private TouristPlaceDto toPlaceDto(TouristPlace p) {
        List<Review> reviews = reviewRepository.findByPlaceIdOrderByCreatedAtDesc(p.getId());
        double avgRating = reviews.isEmpty()
                ? 0.0
                : reviews.stream().mapToInt(Review::getRating).average().orElse(0.0);

        return new TouristPlaceDto(
                p.getId(),
                p.getName(),
                p.getCity(),
                p.getCategory(),
                p.getDescription(),
                p.getAvgCost(),
                p.getBestTimeToVisit(),
                p.getLatitude(),
                p.getLongitude(),
                p.getIsFallbackDefault(),
                Math.round(avgRating * 10.0) / 10.0,
                (long) reviews.size()
        );
    }

    private ReviewResponse toReviewResponse(Review r) {
        return new ReviewResponse(
                r.getId(),
                r.getUser().getId(),
                r.getUser().getName(),
                r.getPlace().getId(),
                r.getPlace().getName(),
                r.getPlace().getCity(),
                r.getRating(),
                r.getComment(),
                r.getCreatedAt()
        );
    }
}
