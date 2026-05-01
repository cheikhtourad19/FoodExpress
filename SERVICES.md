# Services Overview

This document summarizes each service in the food-order-microservice project: main entities, controller endpoints, and request/authentication flow.

---

## 1) api-gateway

Purpose: central gateway that routes requests to backend services, checks token validity and exposes service discovery info.

Key components:

- ConfigGlobalFilter (src/main/java/com/vanhuy/api_gateway/component/ConfigGlobalFilter.java)
  - Extracts `Authorization: Bearer <token>` header for non-public endpoints and calls user-service `/api/v1/auth/validateToken` to check validity.
  - If invalid or absent, returns 401.
  - Does NOT currently parse JWT claims or inject them into forwarded requests.
- AuthService (src/main/java/com/vanhuy/api_gateway/service/AuthService.java)
  - Calls `http://user-service/api/v1/auth/validateToken?token=...` and expects a boolean-wrapped `ValidTokenResponse`.
- GatewayController (src/main/java/com/vanhuy/api_gateway/controller/GatewayController.java)
  - `GET /api/gateway/services-connected` — list discovered services and instances.
- FallbackController
  - `GET /fallback/restaurant`, `/fallback/order`, `/fallback/user` — simple fallback text responses used by CircuitBreaker filters.

Notes on auth/claims: Gateway validates tokens but does not forward claims. Downstream services that rely on Spring Security (e.g., user-service) validate tokens again locally.

---

## 2) eureka-service

Purpose: service discovery (Eureka). Hosts registry; other services register with it.

Config: in `eureka-service` module (standard Spring Eureka server config). See `eureka-service/src/main/resources/application.properties` for the spring.application.name.

---

## 3) user-service

Purpose: user management, authentication, JWT issuance and validation.

Main entities:

- `User` (src/main/java/com/vanhuy/user_service/model/User.java)
  - Fields: `userId`, `username`, `email`, `password`, `address`, `profileImageName`, `roles` (Set<String>), `isActive`.
  - Implements `UserDetails` so it integrates with Spring Security.
- `PasswordResetToken` (src/main/java/com/vanhuy/user_service/model/PasswordResetToken.java)
  - Token, expiryDate, used flag, relation to `User`.

Auth and JWT:

- `JwtUtil` (src/main/java/com/vanhuy/user_service/component/JwtUtil.java)
  - Generates JWT with subject=username and claim `roles`.
  - Validates tokens (both token structure/signature and expiration).
- `AuthController` (src/main/java/com/vanhuy/user_service/controller/AuthController.java)
  - `POST /api/v1/auth/login` — authenticate, returns `AuthResponse` containing JWT
  - `POST /api/v1/auth/register` — register new user
  - `POST /api/v1/auth/validateToken?token=...` — returns `ValidTokenResponse(true|false)` (used by gateway)
  - `POST /api/v1/auth/forgot` and `/reset` — password reset endpoints

Security flow in-service:

- `JwtRequestFilter` (src/main/java/com/vanhuy/user_service/component/JwtRequestFilter.java)
  - Reads the `Authorization` header, extracts JWT, validates it with `JwtUtil`, and if valid loads `UserDetails` & sets `SecurityContextHolder` authentication.
- `SecurityConfig` (src/main/java/com/vanhuy/user_service/config/SecurityConfig.java)
  - Registers `JwtRequestFilter` and enables method-level security. Some endpoints are permitted to all (auth endpoints).
- Controllers use `@AuthenticationPrincipal User user` or method-level `@PreAuthorize(...)` to enforce roles.
  - Important: Several `@PreAuthorize` annotations use `hasRole('ROLE_ADMIN')` (incorrect); correct usage is `hasRole('ADMIN')` (Spring prepends `ROLE_`).

Public/important endpoints (non-exhaustive):

- `POST /api/v1/auth/login`
- `POST /api/v1/auth/register`
- `POST /api/v1/auth/validateToken?token=...`
- `GET /api/v1/users/profile` (requires authentication — uses `@AuthenticationPrincipal`)
- User management endpoints under `/api/v1/users` — some guarded with `@PreAuthorize("hasRole('ADMIN')")` or mistakenly `hasRole('ROLE_ADMIN')`.

---

## 4) restaurant-service

Purpose: manage restaurants and menu items, image uploads for restaurants/menu items.

Main entities:

- `Restaurant` (src/main/java/com/vanhuy/restaurant_service/model/Restaurant.java)
  - `restaurantId`, `name`, `address`, `image`.
- `MenuItem` (src/main/java/com/vanhuy/restaurant_service/model/MenuItem.java)
  - `itemId`, `name`, `price`, `stock`, `imageUrl`, `restaurant` (ManyToOne).

Key endpoints:

- `POST /api/v1/restaurants` — create restaurant
- `GET /api/v1/restaurants` — paged list, optional keyword search
- `POST /api/v1/restaurants/{restaurantId}/upload-image` — upload restaurant image
- `GET /api/v1/restaurants/images/{filename}` — serve image

Menu endpoints:

- `POST /api/v1/menu-items/{restaurantId}` — create menu item
- `GET /api/v1/menu-items/restaurant/{restaurantId}` — list menu items for a restaurant
- `POST /api/v1/menu-items/{menuItemId}/upload-image` — upload menu item image
- `GET /api/v1/menu-items/{menuItemId}` — get price by menu item id

Auth note: This service does not appear to implement its own JWT filter; it expects requests downstream. Currently gateway does not enrich headers with claims, so this service treats requests as unauthenticated unless other infra is present.

---

## 5) order-service

Purpose: create and query orders.

Main entities:

- `Order` (src/main/java/com/vanhuy/order_service/model/Order.java)
  - `orderId`, `userId`, `orderDate`, `totalAmount`, `status`, `paymentStatus`, `orderItems`, `recipientName`, `contactEmail`, `shippingAddress`, `contactPhone`, `isDeleted`.
- `OrderItem` (src/main/java/com/vanhuy/order_service/model/OrderItem.java)
  - `orderItemId`, `order` (ManyToOne), `menuItemId`, `quantity`, `subtotal`.

Key endpoints (OrderController):

- `POST /api/v1/orders` — create order (takes `OrderRequest` DTO)
- `GET /api/v1/orders/{orderId}` — get order by id
- `GET /api/v1/orders` — paged list of orders

Auth note: order-service controllers do not show a JWT filter here; the service expects valid authenticated context or header-based trust if provided. Currently gateway only validates token and does not propagate claims.

---

## 6) notification-service

Purpose: produce/send emails and notifications (via Kafka producer).

Key endpoints (NotificationController):

- `POST /api/v1/notifications/welcome-email` — send welcome email (EmailRequest)
- `POST /api/v1/notifications/order` — send order notification (OrderResponse payload)
- `POST /api/v1/notifications/reset-password-email` — send reset password email

Main flow: receives DTOs and publishes to Kafka producer service, which sends emails.

---

## Authentication & Request Flow (End-to-end)

1. Client calls API Gateway with `Authorization: Bearer <JWT>`.
2. Gateway `ConfigGlobalFilter` checks if endpoint is public; if not, it calls user-service `/api/v1/auth/validateToken?token=...`.
   - If validateToken returns false, gateway responds 401.
   - If true, gateway forwards the request to the appropriate downstream service (via Eureka `lb://` routing).
3. Downstream services behave differently:
   - `user-service` has local JWT parsing and a `JwtRequestFilter` that reads the incoming Authorization header, validates the token, sets `SecurityContextHolder` Authentication, and controllers consume `@AuthenticationPrincipal` or `@PreAuthorize` rules.
   - Other services (restaurant, order, notification) do not have a JWT filter in their codebase scanned; they rely on the gateway or external infra to provide auth context or they accept unauthenticated requests.

Important gaps & recommendations:

- Gateway does not parse JWT claims or add identity headers. If you want downstream services to rely on gateway-provided identity (instead of each service parsing JWT locally), implement claim extraction in the gateway and add headers like `X-User-Id`, `X-User-Name`, `X-Roles` before forwarding.
- Fix `@PreAuthorize` usages that use `hasRole('ROLE_ADMIN')` — change to `hasRole('ADMIN')` to match Spring conventions.
- Decide where token parsing should live: centralized at gateway (and propagate claims) or locally in each service (current approach for user-service). Both are valid; pick one and apply consistently.

---

If you want, I can:

1. Implement claim extraction in the gateway and forward them as headers, and add a small header-to-security filter in services that should trust the gateway.
2. Or make all services parse JWT locally by adding a `JwtRequestFilter` to services that are missing it.

Which option do you prefer? (I can implement option 1 or 2 and update the code accordingly.)
