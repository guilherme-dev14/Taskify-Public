package com.taskifyApplication.websocket;

import com.taskifyApplication.service.JwtService;
import com.taskifyApplication.service.UserService;
import com.taskifyApplication.model.User;
import lombok.RequiredArgsConstructor;
import org.jetbrains.annotations.NotNull;
import org.springframework.http.server.ServerHttpRequest;
import org.springframework.http.server.ServerHttpResponse;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.WebSocketHandler;
import org.springframework.web.socket.server.HandshakeInterceptor;

import java.util.Map;
import java.util.Optional;

@Component
@RequiredArgsConstructor
public class WebSocketAuthInterceptor implements HandshakeInterceptor {

    private final JwtService jwtService;

    private final UserService userService;

    @Override
    public boolean beforeHandshake(ServerHttpRequest request,
                                   @NotNull ServerHttpResponse response,
                                   @NotNull WebSocketHandler wsHandler,
                                   @NotNull Map<String, Object> attributes) throws Exception {

        String authorizationHeader = request.getHeaders().getFirst("Authorization");

        if (authorizationHeader != null && authorizationHeader.startsWith("Bearer ")) {
            String token = authorizationHeader.substring(7);

            try {
                String username = jwtService.extractUsername(token);

                if (username == null) {
                    return false;
                }

                // HIGH FIX: Validate user exists before getting UserDetails
                Optional<User> userOptional = userService.findByUsername(username);
                if (userOptional.isEmpty()) {
                    return false;
                }

                User user = userOptional.get();
                UserDetails userDetails = getUserDetails(username);

                // Validate token with userDetails
                if (!jwtService.isTokenValid(token, userDetails)) {
                    return false;
                }

                // Create authenticated principal
                Authentication authentication = new UsernamePasswordAuthenticationToken(
                    userDetails, null, userDetails.getAuthorities()
                );

                // Store user information in WebSocket session attributes
                attributes.put("user", user);
                attributes.put("authentication", authentication);
                attributes.put("principal", userDetails);

                return true;
            } catch (Exception e) {
                System.err.println("WebSocket authentication failed: " + e.getMessage());
                return false;
            }
        }

        // Reject connection if no valid token
        return false;
    }

    @Override
    public void afterHandshake(@NotNull ServerHttpRequest request,
                               @NotNull ServerHttpResponse response,
                               @NotNull WebSocketHandler wsHandler,
                               Exception exception) {
        // Nothing to do after handshake
    }

    private UserDetails getUserDetails(String username) {
        // HIGH FIX: Return Optional instead of null for safer handling
        return userService.findByUsername(username)
            .map(user -> (UserDetails) org.springframework.security.core.userdetails.User.builder()
                .username(user.getUsername())
                .password(user.getPassword())
                .authorities("ROLE_USER")
                .build())
            .orElseThrow(() -> new IllegalArgumentException("User not found: " + username));
    }
}