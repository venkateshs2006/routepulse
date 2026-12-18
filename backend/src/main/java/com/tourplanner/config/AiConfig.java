package com.tourplanner.config;

import org.springframework.ai.chat.client.ChatClient;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class AiConfig {

    @Bean
    public ChatClient chatClient(ChatClient.Builder builder) {
        return builder
                .defaultSystem("You are an expert AI travel planner and real-time travel companion. " +
                        "Always respond with concise, accurate, structured JSON when requested.")
                .build();
    }
}
