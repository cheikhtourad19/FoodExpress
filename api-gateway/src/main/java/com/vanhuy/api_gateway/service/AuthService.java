package com.vanhuy.api_gateway.service;

import com.vanhuy.api_gateway.dto.ValidTokenResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.web.reactive.function.client.WebClient;
import reactor.core.publisher.Mono;

@Service
public class AuthService {
    private static final Logger logger = LoggerFactory.getLogger(AuthService.class);
    private static final String AUTH_SERVICE_URL = "http://user-service/api/v1/auth/validateToken";

    @Autowired
    private WebClient webClient;

    public Mono<ValidTokenResponse> validateToken(String token) {
        String url = AUTH_SERVICE_URL + "?token=" + token;
        logger.info("Validating token at: {}", url);

        return webClient.post()
                .uri(url)
                .retrieve()
                .bodyToMono(ValidTokenResponse.class)
                .doOnSuccess(response -> logger.info("Token validation successful. Response: {}", response))
                .doOnError(error -> logger.error("Error during token validation", error))
                .onErrorReturn(new ValidTokenResponse(false))
                .timeout(java.time.Duration.ofSeconds(5));
    }
}