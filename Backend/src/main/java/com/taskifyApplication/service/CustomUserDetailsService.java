package com.taskifyApplication.service;

import com.taskifyApplication.exception.ResourceNotFoundException;
import com.taskifyApplication.model.User;
import com.taskifyApplication.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.core.userdetails.User.UserBuilder;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class CustomUserDetailsService implements UserDetailsService {
    // region REPOSITORIES
    private final UserRepository userRepository;

    // endregion

    // region PUBLIC FUNCTION
    @Override
    public UserDetails loadUserByUsername(String usernameOrEmail) throws UsernameNotFoundException {
        User user = findUserByUsernameOrEmail(usernameOrEmail);

        UserBuilder builder = org.springframework.security.core.userdetails.User.builder();
        builder.username(user.getEmail());
        builder.password(user.getPassword());
        builder.authorities("ROLE_USER");

        return builder.build();
    }

    /**
     * Busca um usuário por username ou email
     * @param usernameOrEmail Username ou email do usuário
     * @return User encontrado
     * @throws UsernameNotFoundException se o usuário não for encontrado
     */
    public User findUserByUsernameOrEmail(String usernameOrEmail) throws UsernameNotFoundException {
        // Tenta buscar por email primeiro
        return userRepository.findByEmail(usernameOrEmail)
                .or(() -> userRepository.findByUsername(usernameOrEmail))
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + usernameOrEmail));
    }
    // endregion
}