package com.taskifyApplication.service;

import com.taskifyApplication.exception.ResourceNotFoundException;
import com.taskifyApplication.model.User;
import com.taskifyApplication.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

/**
 * Base service class providing common functionality for all services.
 * This reduces code duplication and provides a consistent way to access common operations.
 */
@RequiredArgsConstructor
public abstract class BaseService {

    protected final UserRepository userRepository;
    protected final MessageService messageService;

    /**
     * Get the currently authenticated user from the security context.
     *
     * @return The currently authenticated User
     * @throws ResourceNotFoundException if the user is not found in the database
     */
    protected User getCurrentUser() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        String email = authentication.getName();
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException(
                    messageService.getMessage("error.user.notfound")
                ));
    }

    /**
     * Get the email of the currently authenticated user.
     *
     * @return The email of the current user
     */
    protected String getCurrentUserEmail() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        return authentication.getName();
    }

    /**
     * Check if a user is currently authenticated.
     *
     * @return true if a user is authenticated, false otherwise
     */
    protected boolean isAuthenticated() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        return authentication != null && authentication.isAuthenticated()
            && !"anonymousUser".equals(authentication.getPrincipal());
    }
}
