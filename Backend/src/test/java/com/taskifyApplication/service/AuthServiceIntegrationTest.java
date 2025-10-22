package com.taskifyApplication.service;

import com.taskifyApplication.dto.UserDto.CreateUserRequestDTO;
import com.taskifyApplication.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.junit.jupiter.api.BeforeEach;
import org.mockito.Mockito;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.test.annotation.DirtiesContext;


@SpringBootTest
@DirtiesContext(classMode = DirtiesContext.ClassMode.BEFORE_EACH_TEST_METHOD)
@RequiredArgsConstructor
public class AuthServiceIntegrationTest {

    // Classe interna que fornece um "duplo" do JavaMailSender para os testes
    @TestConfiguration
    static class MailSenderTestConfig {
        @Bean
        public JavaMailSender javaMailSender() {
            return Mockito.mock(JavaMailSender.class);
        }
    }
    private CreateUserRequestDTO validRequest;

    @BeforeEach
    void setUp() {
        validRequest = new CreateUserRequestDTO();
        validRequest.setEmail("test.user@example.com");
        validRequest.setUsername("testuser");
        validRequest.setPassword("ValidPassword123");
        validRequest.setFirstName("Test");
        validRequest.setLastName("User");
    }
}