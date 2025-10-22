package com.taskifyApplication.service;

import com.taskifyApplication.dto.UserDto.AuthResponseDTO;
import com.taskifyApplication.dto.UserDto.CreateUserRequestDTO;
import com.taskifyApplication.dto.UserDto.LoginRequestDTO;
import com.taskifyApplication.dto.UserDto.UserDTO;
import com.taskifyApplication.exception.DuplicateResourceException;
import com.taskifyApplication.exception.InvalidFormatException;
import com.taskifyApplication.model.User;
import com.taskifyApplication.repository.UserRepository;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseCookie;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import static com.taskifyApplication.service.UserService.getUserDTO;

@Service
@RequiredArgsConstructor
public class AuthService {

    // region REPOSITORIES
    private final UserRepository userRepository;

    private final PasswordEncoder passwordEncoder;

    private final JwtService jwtService;

    private final AuthenticationManager authenticationManager;

    private final CustomUserDetailsService userDetailsService;

    private final ValidationService validationService;

    private final EmailService emailService;

    private final MessageService messageService;

    @Value("${spring.mail.from}")
    private String mailFrom;

    @Value("${app.cookie.secure:false}")
    private boolean cookieSecure;
    // endregion

    // region PUBLIC FUNCTIONS
    public AuthResponseDTO register(CreateUserRequestDTO request, HttpServletResponse response) {
        if (!validationService.isValidEmail(request.getEmail())) {
            throw new InvalidFormatException(messageService.getMessage("error.auth.invalid.email.format"));
        }

        if (!validationService.isValidUsername(request.getUsername())) {
            throw new InvalidFormatException(messageService.getMessage("error.auth.invalid.username.format"));
        }

        if (!validationService.isValidPassword(request.getPassword())) {
            throw new InvalidFormatException(messageService.getMessage("error.auth.invalid.password.format"));
        }

        request.setEmail(validationService.sanitizeString(request.getEmail()));
        request.setUsername(validationService.sanitizeString(request.getUsername()));
        request.setFirstName(validationService.sanitizeString(request.getFirstName()));
        request.setLastName(validationService.sanitizeString(request.getLastName()));

        if (userRepository.existsByEmail(request.getEmail())) {
            throw new DuplicateResourceException(
                messageService.getMessage("error.auth.email.already.exists", request.getEmail())
            );
        }

        if (userRepository.existsByUsername(request.getUsername())) {
            throw new DuplicateResourceException(
                messageService.getMessage("error.auth.username.already.exists", request.getUsername())
            );
        }

        User user = User.builder()
                .email(request.getEmail())
                .username(request.getUsername())
                .firstName(request.getFirstName())
                .lastName(request.getLastName())
                .password(passwordEncoder.encode(request.getPassword()))
                .build();

        user = userRepository.save(user);
        emailService.sendWelcomeEmail(user.getEmail(), user.getFirstName());

        UserDetails userDetails = userDetailsService.loadUserByUsername(user.getEmail());
        String token = jwtService.generateToken(userDetails);

        ResponseCookie cookie = createSecureCookie(token, 24 * 60 * 60);
        response.addHeader(HttpHeaders.SET_COOKIE, cookie.toString());

        return AuthResponseDTO.builder()

                .user(convertToProfileDTO(user))
                .build();
    }

    public AuthResponseDTO login(LoginRequestDTO request, HttpServletResponse response) {
        authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(
                        request.getUsernameOrEmail(),
                        request.getPassword()
                )
        );

        User user = userDetailsService.findUserByUsernameOrEmail(request.getUsernameOrEmail());

        UserDetails userDetails = userDetailsService.loadUserByUsername(user.getEmail());
        String token = jwtService.generateToken(userDetails);

        ResponseCookie cookie = createSecureCookie(token, 24 * 60 * 60); // 1 dia
        response.addHeader(HttpHeaders.SET_COOKIE, cookie.toString());

        return AuthResponseDTO.builder()
                .token(token)
                .user(convertToProfileDTO(user))
                .build();
    }

    public void logout(HttpServletResponse response) {
        ResponseCookie cookie = createSecureCookie("", 0); // Expira o cookie
        response.addHeader(HttpHeaders.SET_COOKIE, cookie.toString());
    }

    // endregion

    // region PRIVATE FUNCTIONS
    private UserDTO convertToProfileDTO(User user) {
        return getUserDTO(user);
    }

    /**
     * Cria um cookie JWT seguro com configurações baseadas no ambiente
     * @param token JWT token
     * @param maxAge Tempo de vida do cookie em segundos
     * @return ResponseCookie configurado
     */
    private ResponseCookie createSecureCookie(String token, long maxAge) {
        return ResponseCookie.from("jwt-token", token)
                .httpOnly(true)
                .secure(cookieSecure) // Controlado por variável de ambiente
                .sameSite("Strict")
                .path("/")
                .maxAge(maxAge)
                .build();
    }
    // endregion
}
