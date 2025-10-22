package com.taskifyApplication.service;

import com.taskifyApplication.dto.UserDto.UpdateProfileDTO;
import com.taskifyApplication.dto.UserDto.UserDTO;
import com.taskifyApplication.dto.UserDto.UserStatsDTO;
import com.taskifyApplication.dto.UserDto.UserSettingsDTO;
import com.taskifyApplication.dto.UserDto.ChangePasswordDTO;
import com.taskifyApplication.exception.DuplicateResourceException;
import com.taskifyApplication.exception.InvalidFormatException;
import com.taskifyApplication.exception.ResourceNotFoundException;
import com.taskifyApplication.model.*;
import com.taskifyApplication.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Lazy;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

@Service
public class UserService {
    // region REPOSITORIES

    private final UserRepository userRepository;

    private final UserSettingsRepository userSettingsRepository;

    private final PasswordEncoder passwordEncoder;

    private final WorkspaceRepository workspaceRepository;

    private final WorkspaceMemberRepository workspaceMemberRepository;

    private final WorkspaceInvitationRepository workspaceInvitationRepository;

    // CRITICAL FIX: Use @Lazy to break circular dependency UserService <-> WorkspaceService
    private final WorkspaceService workspaceService;

    private final MessageService messageService;

    // Constructor with @Lazy injection for WorkspaceService
    public UserService(
            UserRepository userRepository,
            UserSettingsRepository userSettingsRepository,
            PasswordEncoder passwordEncoder,
            WorkspaceRepository workspaceRepository,
            WorkspaceMemberRepository workspaceMemberRepository,
            WorkspaceInvitationRepository workspaceInvitationRepository,
            @Lazy WorkspaceService workspaceService,
            MessageService messageService
    ) {
        this.userRepository = userRepository;
        this.userSettingsRepository = userSettingsRepository;
        this.passwordEncoder = passwordEncoder;
        this.workspaceRepository = workspaceRepository;
        this.workspaceMemberRepository = workspaceMemberRepository;
        this.workspaceInvitationRepository = workspaceInvitationRepository;
        this.workspaceService = workspaceService;
        this.messageService = messageService;
    }
    // endregion

    // region PUBLIC FUNCTIONS
    public UserDTO getCurrentUserProfile() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        String email = authentication.getName();

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        return convertToProfileDTO(user);
    }
    public void deleteCurrentUserProfile(){
        User currentUser = getCurrentUser();

        // CRITICAL FIX: Allow deletion even if user owns workspaces
        // Automatically handle workspace ownership before deleting user
        List<Workspace> ownedWorkspaces = workspaceRepository.findByOwner(currentUser);

        for (Workspace workspace : ownedWorkspaces) {
            // Try to transfer ownership to another admin, otherwise delete workspace
            List<WorkspaceMember> adminMembers = workspaceMemberRepository.findByWorkspaceAndRole(workspace, RoleEnum.ADMIN);

            boolean ownershipTransferred = false;
            for (WorkspaceMember admin : adminMembers) {
                if (!admin.getUser().equals(currentUser)) {
                    // Transfer ownership to this admin
                    workspace.setOwner(admin.getUser());
                    workspaceRepository.save(workspace);
                    ownershipTransferred = true;
                    break;
                }
            }

            // If no admin to transfer to, try regular members
            if (!ownershipTransferred) {
                List<WorkspaceMember> allMembers = workspaceMemberRepository.findByWorkspace(workspace);
                for (WorkspaceMember member : allMembers) {
                    if (!member.getUser().equals(currentUser)) {
                        // Promote member to owner
                        workspace.setOwner(member.getUser());
                        member.setRole(RoleEnum.ADMIN);
                        workspaceRepository.save(workspace);
                        workspaceMemberRepository.save(member);
                        ownershipTransferred = true;
                        break;
                    }
                }
            }

            // CRITICAL FIX: If still no one to transfer to, use WorkspaceService to properly delete
            // This ensures all dependencies (tasks, categories, notifications, etc) are deleted first
            if (!ownershipTransferred) {
                workspaceService.deleteWorkspaceInternal(workspace);
            }
        }

        // Remove user from all workspace memberships
        workspaceMemberRepository.deleteByUser(currentUser);

        // Remove all pending invitations
        workspaceInvitationRepository.deleteByInvitedUser(currentUser);

        // Finally delete the user
        userRepository.delete(currentUser);
    }

    public void deleteUserByEmail(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with email: " + email));

        // Force delete all workspaces owned by this user
        workspaceRepository.findByOwner(user).forEach(workspace -> {
            workspaceRepository.delete(workspace);
        });

        // Delete all workspace memberships
        workspaceMemberRepository.deleteByUser(user);

        // Delete all workspace invitations
        workspaceInvitationRepository.deleteByInvitedUser(user);

        // Finally delete the user
        userRepository.delete(user);
    }

    public UserDTO updateCurrentUserProfile(UpdateProfileDTO updateDTO) {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        String email = authentication.getName();

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));


        if (!user.getUsername().equals(updateDTO.getUsername()) &&
                userRepository.existsByUsername(updateDTO.getUsername())) {
            throw new DuplicateResourceException(messageService.getMessage("error.user.username.exists"));
        }

        user.setUsername(updateDTO.getUsername());
        user.setFirstName(updateDTO.getFirstName());
        user.setLastName(updateDTO.getLastName());
        if (updateDTO.getBio() != null) user.setBio(updateDTO.getBio());
        if (updateDTO.getLocation() != null) user.setLocation(updateDTO.getLocation());
        if (updateDTO.getWebsite() != null) user.setWebsite(updateDTO.getWebsite());

        user = userRepository.save(user);
        return convertToProfileDTO(user);
    }

    public UserStatsDTO getCurrentUserStats() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        String email = authentication.getName();

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        UserStatsDTO stats = new UserStatsDTO();
        stats.setTasksCompleted((int) user.getAssignedTasks().stream()
                .filter(task -> task.getStatus() != null && TaskStatusType.isCompleted(task.getStatus().getName()))
                .count());
        stats.setProjectsActive(user.getWorkspaceMemberships().size());
        stats.setTeamMembers((int) user.getWorkspaceMemberships().stream()
                .mapToInt(membership -> membership.getWorkspace().getMembers().size())
                .sum());
        stats.setTotalWorkspaces(user.getWorkspaceMemberships().size());
        
        return stats;
    }

    public UserSettingsDTO getCurrentUserSettings() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        String email = authentication.getName();

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        UserSettings settings = userSettingsRepository.findByUser(user)
                .orElseGet(() -> createDefaultSettings(user));

        return convertToSettingsDTO(settings);
    }

    public UserSettingsDTO updateCurrentUserSettings(UserSettingsDTO settingsDTO) {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        String email = authentication.getName();

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        UserSettings settings = userSettingsRepository.findByUser(user)
                .orElseGet(() -> createDefaultSettings(user));

        if (settingsDTO.getTheme() != null) settings.setTheme(settingsDTO.getTheme());
        if (settingsDTO.getLanguage() != null) settings.setLanguage(settingsDTO.getLanguage());
        if (settingsDTO.getEmailNotifications() != null) settings.setEmailNotifications(settingsDTO.getEmailNotifications());
        if (settingsDTO.getPushNotifications() != null) settings.setPushNotifications(settingsDTO.getPushNotifications());
        if (settingsDTO.getWeeklyReports() != null) settings.setWeeklyReports(settingsDTO.getWeeklyReports());
        if (settingsDTO.getTaskReminders() != null) settings.setTaskReminders(settingsDTO.getTaskReminders());
        if (settingsDTO.getTeamUpdates() != null) settings.setTeamUpdates(settingsDTO.getTeamUpdates());

        settings = userSettingsRepository.save(settings);
        return convertToSettingsDTO(settings);
    }

    public void changeCurrentUserPassword(ChangePasswordDTO changePasswordDTO) {
        if (!changePasswordDTO.getNewPassword().equals(changePasswordDTO.getConfirmPassword())) {
            throw new InvalidFormatException(messageService.getMessage("error.user.password.mismatch"));
        }

        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        String email = authentication.getName();

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        if (!passwordEncoder.matches(changePasswordDTO.getCurrentPassword(), user.getPassword())) {
            throw new InvalidFormatException(messageService.getMessage("error.user.password.incorrect"));
        }

        user.setPassword(passwordEncoder.encode(changePasswordDTO.getNewPassword()));
        userRepository.save(user);
    }

    public UserDTO completeTutorial() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        String email = authentication.getName();

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        user.setHasCompletedTutorial(true);
        user = userRepository.save(user);
        return convertToProfileDTO(user);
    }

    public UserDTO resetTutorial() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        String email = authentication.getName();

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        user.setHasCompletedTutorial(false);
        user = userRepository.save(user);
        return convertToProfileDTO(user);
    }
    // endregion

    // region ADDITIONAL METHODS
    public User getCurrentUser() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        String email = authentication.getName();
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
    }

    public User getUserFromAuthentication(Authentication authentication) {
        String email = authentication.getName();
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
    }

    public Optional<User> findByEmail(String email) {
        return userRepository.findByEmail(email);
    }

    public Optional<User> findByUsername(String username) {
        return userRepository.findByUsername(username);
    }

    public Optional<User> findById(Long id) {
        return userRepository.findById(id);
    }
    // endregion

    // region PRIVATE FUNCTIONS
    private UserDTO convertToProfileDTO(User user) {
        return getUserDTO(user);
    }

    private UserSettings createDefaultSettings(User user) {
        UserSettings settings = UserSettings.builder()
                .user(user)
                .build();
        return userSettingsRepository.save(settings);
    }

    private UserSettingsDTO convertToSettingsDTO(UserSettings settings) {
        UserSettingsDTO dto = new UserSettingsDTO();
        dto.setTheme(settings.getTheme());
        dto.setLanguage(settings.getLanguage());
        dto.setEmailNotifications(settings.getEmailNotifications());
        dto.setPushNotifications(settings.getPushNotifications());
        dto.setWeeklyReports(settings.getWeeklyReports());
        dto.setTaskReminders(settings.getTaskReminders());
        dto.setTeamUpdates(settings.getTeamUpdates());
        return dto;
    }

    static UserDTO getUserDTO(User user) {
        UserDTO dto = new UserDTO();
        dto.setId(user.getId());
        dto.setEmail(user.getEmail());
        dto.setUsername(user.getUsername());
        dto.setFirstName(user.getFirstName());
        dto.setLastName(user.getLastName());
        dto.setBio(user.getBio());
        dto.setLocation(user.getLocation());
        dto.setWebsite(user.getWebsite());
        dto.setHasCompletedTutorial(user.getHasCompletedTutorial());
        dto.setCreatedAt(user.getCreatedAt().toOffsetDateTime());
        return dto;
    }

    // endregion
}