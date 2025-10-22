package com.taskifyApplication.service;

import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.thymeleaf.TemplateEngine;
import org.thymeleaf.context.Context;

import java.util.Map;
import java.util.concurrent.CompletableFuture;

@Service
@RequiredArgsConstructor
@Slf4j
public class EmailService {

    private final JavaMailSender mailSender;

    private final TemplateEngine templateEngine;

    @Value("${spring.mail.from}")
    private String mailFrom;

    @Value("${app.frontendBaseUrl}")
    private String frontendBaseUrl;

    @Async("emailExecutor")
    protected CompletableFuture<Boolean> sendHtmlEmail(String to, String subject, String templateName, Map<String, Object> variables) {
        return sendHtmlEmailWithRetry(to, subject, templateName, variables, 3);
    }

    private CompletableFuture<Boolean> sendHtmlEmailWithRetry(String to, String subject, String templateName, Map<String, Object> variables, int maxRetries) {
        return CompletableFuture.supplyAsync(() -> {
            for (int attempt = 1; attempt <= maxRetries; attempt++) {
                try {
                    MimeMessage mimeMessage = mailSender.createMimeMessage();
                    MimeMessageHelper helper = new MimeMessageHelper(mimeMessage, "UTF-8");

                    // Process Thymeleaf template
                    Context context = new Context();
                    context.setVariables(variables);
                    String htmlContent = templateEngine.process(templateName, context);

                    helper.setTo(to);
                    helper.setFrom(mailFrom);
                    helper.setSubject(subject);
                    helper.setText(htmlContent, true);

                    mailSender.send(mimeMessage);

                    log.info("Email sent successfully on attempt {} using Thymeleaf template: {}", attempt, templateName);
                    return true; // Success

                } catch (MessagingException e) {
                    log.warn("Email send attempt {}/{} failed: {}", attempt, maxRetries, e.getMessage());

                    if (attempt == maxRetries) {
                        log.error("All email send attempts failed: {}", e.getMessage());
                        return false; // All attempts failed
                    }

                    // Wait before retry (exponential backoff)
                    try {
                        Thread.sleep(1000L * attempt); // 1s, 2s, 3s delays
                    } catch (InterruptedException ie) {
                        Thread.currentThread().interrupt();
                        return false;
                    }
                } catch (Exception e) {
                    log.error("Unexpected error sending email on attempt {}: {}", attempt, e.getMessage());
                    if (attempt == maxRetries) {
                        return false;
                    }
                }
            }
            return false;
        });
    }

    public void sendWelcomeEmail(String to, String name) {
        log.debug("Sending welcome email");
        sendHtmlEmail(to,
                "Bem-vindo ao Taskify!",
                "welcome-email",
                Map.of("name", name)
        ).thenAccept(success -> {
            if (success) {
                log.info("Welcome email sent successfully");
            } else {
                log.error("Failed to send welcome email");
            }
        });
    }

    public void sendPasswordResetEmail(String to, String name, String token) {
        log.debug("Sending password reset email");
        String resetLink = frontendBaseUrl + "/reset-password?token=" + token;
        sendHtmlEmail(to,
                "Taskify - Redefinição de Senha",
                "password-reset-email",
                Map.of("name", name, "resetLink", resetLink)
        ).thenAccept(success -> {
            if (success) {
                log.info("Password reset email sent successfully");
            } else {
                log.error("Failed to send password reset email");
            }
        });
    }

    public void sendWorkspaceInviteEmail(String to, String inviterName, String workspaceName, String inviteLink) {
        sendHtmlEmail(to,
                "Você foi convidado para um workspace no Taskify!",
                "workspace-invite-email",
                Map.of("inviterName", inviterName, "workspaceName", workspaceName, "inviteLink", inviteLink)
        );
    }

    public void sendTaskAssignedEmail(String to, String assigneeName, String assignerName, String workspaceName, String taskTitle, String taskDueDate, String taskLink) {
        sendHtmlEmail(to,
                "Nova tarefa atribuída a você: " + taskTitle,
                "task-assigned-email",
                Map.of(
                        "assigneeName", assigneeName,
                        "assignerName", assignerName,
                        "workspaceName", workspaceName,
                        "taskTitle", taskTitle,
                        "taskDueDate", taskDueDate,
                        "taskLink", taskLink
                )
        );
    }
}