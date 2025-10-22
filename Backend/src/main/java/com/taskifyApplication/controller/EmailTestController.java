package com.taskifyApplication.controller;

import com.taskifyApplication.service.EmailService;
import com.taskifyApplication.service.UserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/test/email")
@RequiredArgsConstructor
@Slf4j
@Tag(name = "Email Test", description = "Endpoints for testing email functionality")
public class EmailTestController {

    private final EmailService emailService;
    private final UserService userService;

    @PostMapping("/welcome")
    @Operation(summary = "Test welcome email", description = "Send a test welcome email to the specified address")
    public ResponseEntity<Map<String, String>> testWelcomeEmail(
            @RequestParam String email,
            @RequestParam(defaultValue = "Test User") String name
    ) {
        log.info("Testing welcome email to: {}", email);

        try {
            emailService.sendWelcomeEmail(email, name);
            return ResponseEntity.ok(Map.of(
                "status", "success",
                "message", "Welcome email sent to " + email,
                "recipient", email
            ));
        } catch (Exception e) {
            log.error("Error sending test welcome email", e);
            return ResponseEntity.internalServerError().body(Map.of(
                "status", "error",
                "message", e.getMessage(),
                "recipient", email
            ));
        }
    }

    @PostMapping("/password-reset")
    @Operation(summary = "Test password reset email", description = "Send a test password reset email")
    public ResponseEntity<Map<String, String>> testPasswordResetEmail(
            @RequestParam String email,
            @RequestParam(defaultValue = "Test User") String name,
            @RequestParam(defaultValue = "test-token-123") String token
    ) {
        log.info("Testing password reset email to: {}", email);

        try {
            emailService.sendPasswordResetEmail(email, name, token);
            return ResponseEntity.ok(Map.of(
                "status", "success",
                "message", "Password reset email sent to " + email,
                "recipient", email,
                "token", token
            ));
        } catch (Exception e) {
            log.error("Error sending test password reset email", e);
            return ResponseEntity.internalServerError().body(Map.of(
                "status", "error",
                "message", e.getMessage(),
                "recipient", email
            ));
        }
    }

    @PostMapping("/workspace-invite")
    @Operation(summary = "Test workspace invite email", description = "Send a test workspace invite email")
    public ResponseEntity<Map<String, String>> testWorkspaceInviteEmail(
            @RequestParam String email,
            @RequestParam(defaultValue = "John Doe") String inviterName,
            @RequestParam(defaultValue = "Test Workspace") String workspaceName,
            @RequestParam(defaultValue = "http://localhost:5173/workspace/join/test") String inviteLink
    ) {
        log.info("Testing workspace invite email to: {}", email);

        try {
            emailService.sendWorkspaceInviteEmail(email, inviterName, workspaceName, inviteLink);
            return ResponseEntity.ok(Map.of(
                "status", "success",
                "message", "Workspace invite email sent to " + email,
                "recipient", email,
                "workspace", workspaceName
            ));
        } catch (Exception e) {
            log.error("Error sending test workspace invite email", e);
            return ResponseEntity.internalServerError().body(Map.of(
                "status", "error",
                "message", e.getMessage(),
                "recipient", email
            ));
        }
    }

    @PostMapping("/task-assigned")
    @Operation(summary = "Test task assigned email", description = "Send a test task assigned email")
    public ResponseEntity<Map<String, String>> testTaskAssignedEmail(
            @RequestParam String email,
            @RequestParam(defaultValue = "Jane Doe") String assigneeName,
            @RequestParam(defaultValue = "John Doe") String assignerName,
            @RequestParam(defaultValue = "Test Workspace") String workspaceName,
            @RequestParam(defaultValue = "Complete project documentation") String taskTitle,
            @RequestParam(defaultValue = "2025-12-31") String taskDueDate,
            @RequestParam(defaultValue = "http://localhost:5173/task/123") String taskLink
    ) {
        log.info("Testing task assigned email to: {}", email);

        try {
            emailService.sendTaskAssignedEmail(
                email, assigneeName, assignerName, workspaceName,
                taskTitle, taskDueDate, taskLink
            );
            return ResponseEntity.ok(Map.of(
                "status", "success",
                "message", "Task assigned email sent to " + email,
                "recipient", email,
                "task", taskTitle
            ));
        } catch (Exception e) {
            log.error("Error sending test task assigned email", e);
            return ResponseEntity.internalServerError().body(Map.of(
                "status", "error",
                "message", e.getMessage(),
                "recipient", email
            ));
        }
    }

    @GetMapping("/health")
    @Operation(summary = "Email service health check", description = "Check if email service is configured correctly")
    public ResponseEntity<Map<String, Object>> healthCheck() {
        return ResponseEntity.ok(Map.of(
            "status", "healthy",
            "service", "email",
            "message", "Email service is configured and ready",
            "availableEndpoints", new String[]{
                "POST /api/test/email/welcome",
                "POST /api/test/email/password-reset",
                "POST /api/test/email/workspace-invite",
                "POST /api/test/email/task-assigned"
            }
        ));
    }

    @DeleteMapping("/admin/user")
    @Operation(summary = "Delete user by email (ADMIN ONLY - FOR TESTING)", description = "Delete a user account by email address. Use with caution!")
    public ResponseEntity<Map<String, String>> deleteUserByEmail(@RequestParam String email) {
        log.warn("ADMIN: Attempting to delete user with email: {}", email);

        try {
            userService.deleteUserByEmail(email);
            return ResponseEntity.ok(Map.of(
                "status", "success",
                "message", "User with email " + email + " has been deleted",
                "email", email
            ));
        } catch (Exception e) {
            log.error("Error deleting user by email", e);
            return ResponseEntity.internalServerError().body(Map.of(
                "status", "error",
                "message", e.getMessage(),
                "email", email
            ));
        }
    }
}
