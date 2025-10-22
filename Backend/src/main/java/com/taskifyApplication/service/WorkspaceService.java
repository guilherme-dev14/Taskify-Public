// Ficheiro: taskifyApplication/service/WorkspaceService.java

package com.taskifyApplication.service;

import com.taskifyApplication.dto.WorkspaceDto.*;
import com.taskifyApplication.dto.UserDto.UserSummaryDTO;
import com.taskifyApplication.exception.DuplicateResourceException;
import com.taskifyApplication.exception.ForbiddenException;
import com.taskifyApplication.exception.InvalidFormatException;
import com.taskifyApplication.exception.ResourceNotFoundException;
import com.taskifyApplication.model.*;
import com.taskifyApplication.repository.*;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.Collectors;


@Service
@Transactional
@RequiredArgsConstructor
public class WorkspaceService {

    private final WorkspaceRepository workspaceRepository;

    private final WorkspaceMemberRepository workspaceMemberRepository;

    private final UserRepository userRepository;

    private final TaskRepository taskRepository;

    private final TimeTrackingRepository timeTrackingRepository;

    private final TaskHistoryRepository taskHistoryRepository;

    private final ActivityRepository activityRepository;

    private final CategoryRepository categoryRepository;

    private final WorkspaceInvitationRepository workspaceInvitationRepository;

    @PersistenceContext
    private EntityManager entityManager;


    private final ValidationService validationService;

    private final NotificationOrchestratorService notifier;

    private final MessageService messageService;

    // region CRUD
    public Page<WorkspaceNameDTO> getUserWorkspaces(Pageable pageable) {
        User currentUser = getCurrentUser();
        return workspaceRepository.findAllAccessibleByUser(currentUser, pageable);
    }

    public WorkspaceSummaryDTO getWorkspaceSummary(Long id) {
        User currentUser = getCurrentUser();
        if (workspaceRepository.existsById(id) && workspaceRepository.accessibleForUser(currentUser, id)) {
            return convertToWorkspaceSummaryDTO(workspaceRepository.getReferenceById(id));
        } else {
            throw new ResourceNotFoundException(messageService.getMessage("error.workspace.notfound", id));
        }
    }

    public Workspace getWorkspaceById(Long workspaceId) {
        User currentUser = getCurrentUser();
        if (workspaceRepository.existsById(workspaceId)
                && workspaceRepository.accessibleForUser(currentUser, workspaceId))
        {
            return workspaceRepository.findById(workspaceId)
                    .orElseThrow(() -> new ResourceNotFoundException(
                        messageService.getMessage("error.workspace.notfound", workspaceId)
                    ));
        }
        else {
            throw new ForbiddenException(messageService.getMessage("error.workspace.no.permission"));
        }
    }

    public WorkspaceResponseDTO createWorkspace(CreateWorkspaceDTO createWorkspaceDTO) {
        User owner = getCurrentUser();
        List<Workspace> existingWorkspaces = workspaceRepository.findByOwner(owner);
        boolean nameExists = existingWorkspaces.stream()
                .anyMatch(w -> w.getName().equalsIgnoreCase(createWorkspaceDTO.getName()));

        if (nameExists) {
            throw new DuplicateResourceException(
                messageService.getMessage("error.workspace.name.required")
            );
        }

        Workspace workspace = Workspace.builder()
                .name(validationService.sanitizeString(createWorkspaceDTO.getName()))
                .description(validationService.sanitizeHtml(createWorkspaceDTO.getDescription()))
                .owner(owner)
                .inviteCode(generateInviteCode())
                .build();

        workspace.addDefaultStatuses();
        workspace = workspaceRepository.save(workspace);

        WorkspaceMember ownerMember = WorkspaceMember.builder()
                .workspace(workspace)
                .user(owner)
                .role(RoleEnum.OWNER)
                .build();

        workspaceMemberRepository.save(ownerMember);

        return convertToWorkspaceResponseDTO(workspace);
    }


    public void leaveWorkspace(Long workspaceId) {
        User currentUser = getCurrentUser();
        Workspace workspace = getWorkspaceById(workspaceId);

       if (workspace.getOwner().getId().equals(currentUser.getId())) {
            throw new ForbiddenException(messageService.getMessage("error.workspace.owner.cannot.leave"));
        }

        Optional<WorkspaceMember> member = workspaceMemberRepository.findByWorkspaceAndUser(workspace, currentUser);

        if (member.isPresent()) {
            workspaceMemberRepository.delete(member.get());
        } else {
            throw new InvalidFormatException(messageService.getMessage("error.workspace.user.not.member"));
        }
    }

    @Transactional
    public void deleteWorkspace(Long workspaceId) {
        Workspace workspace = workspaceRepository.findById(workspaceId)
                .orElseThrow(() -> new ResourceNotFoundException(messageService.getMessage("error.workspace.notfound", workspaceId)));
        User user = getCurrentUser();

        if (!workspace.getOwner().getId().equals(user.getId())) {
            throw new ForbiddenException(messageService.getMessage("error.workspace.delete.not.owner"));
        }

        // Use internal method to delete workspace and all its dependencies
        deleteWorkspaceInternal(workspace);
    }

    // CRITICAL FIX: Internal method to delete workspace without ownership check
    // Used by account deletion to cleanup workspaces when transferring ownership fails
    public void deleteWorkspaceInternal(Workspace workspace) {
        List<Task> tasks = taskRepository.findByWorkspace(workspace);
        if (!tasks.isEmpty()) {
            List<Long> taskIds = tasks.stream().map(Task::getId).collect(Collectors.toList());

            entityManager.createQuery("UPDATE Activity a SET a.task = null WHERE a.task.id IN :taskIds")
                    .setParameter("taskIds", taskIds)
                    .executeUpdate();
            timeTrackingRepository.deleteByTaskIdIn(taskIds);

            taskHistoryRepository.deleteByTaskIdIn(taskIds);

            taskRepository.deleteAll(tasks);
        }

        activityRepository.deleteByWorkspaceId(workspace.getId());

        List<Category> categories = categoryRepository.getAllCategoriesFromWorkspace(workspace.getId());
        if (!categories.isEmpty()) {
            categoryRepository.deleteAll(categories);
        }

        entityManager.createQuery("DELETE FROM Notification n WHERE n.workspace.id = :workspaceId")
                .setParameter("workspaceId", workspace.getId())
                .executeUpdate();

        workspaceRepository.delete(workspace);
    }


    public WorkspaceResponseDTO updateWorkspace(UpdateWorkspaceDTO updateWorkspaceDTO) {

        Workspace workspace = workspaceRepository.findById(updateWorkspaceDTO.getId())
                .orElseThrow(() -> new ResourceNotFoundException(messageService.getMessage("error.workspace.notfound")));
        User user = getCurrentUser();
        if (!workspace.getOwner().getId().equals(user.getId())) {
            throw new ForbiddenException(messageService.getMessage("error.workspace.update.not.owner"));
        }
        if(updateWorkspaceDTO.getName() != null && !updateWorkspaceDTO.getName().equals(workspace.getName())) {
            workspace.setName(validationService.sanitizeString(updateWorkspaceDTO.getName()));
        }
        if(updateWorkspaceDTO.getDescription() != null && !updateWorkspaceDTO.getDescription().equals(workspace.getDescription())) {
            workspace.setDescription(validationService.sanitizeHtml(updateWorkspaceDTO.getDescription()));
        }
        workspaceRepository.save(workspace);
        return convertToWorkspaceResponseDTO(workspace);
    }

    public List<WorkspaceNameDTO> getUserWorkspacesList() {
        User currentUser = getCurrentUser();
        return workspaceRepository.findAllAccessibleByUser(currentUser);
    }
    // endregion

    // region MEMBERS CONFIG
    public void inviteUserToWorkspace(Long workspaceId, User userToInvite, RoleEnum role) {
        if (userToInvite == null) {
            throw new IllegalArgumentException("User to invite cannot be null");
        }

        Workspace workspace = getWorkspaceById(workspaceId);
        User requestingUser = getCurrentUser();

        if (!canUserManageWorkspace(workspace)) {
            throw new ForbiddenException(messageService.getMessage("error.workspace.invite.no.permission"));
        }

        // Check if user is already a member
        if (workspaceMemberRepository.existsByWorkspaceAndUser(workspace, userToInvite)) {
            throw new DuplicateResourceException(messageService.getMessage("error.workspace.already.member"));
        }

        // Check if there's already a pending invitation
        if (workspaceInvitationRepository.existsByWorkspaceAndInvitedUserAndStatus(
                workspace, userToInvite, WorkspaceInvitation.InvitationStatus.PENDING)) {
            throw new DuplicateResourceException(messageService.getMessage("error.workspace.invitation.pending"));
        }

        // Create the invitation instead of adding directly
        WorkspaceInvitation invitation = WorkspaceInvitation.builder()
                .workspace(workspace)
                .invitedUser(userToInvite)
                .inviter(requestingUser)
                .proposedRole(role)
                .status(WorkspaceInvitation.InvitationStatus.PENDING)
                .build();

        workspaceInvitationRepository.save(invitation);

        // Send notification and email
        notifier.notifyUserOfWorkspaceInvite(requestingUser, userToInvite, workspace);
    }

    public void addMemberToWorkspace(Long workspaceId, User userToAdd, RoleEnum role) {
        Workspace workspace = getWorkspaceById(workspaceId);

        if (workspaceMemberRepository.existsByWorkspaceAndUser(workspace, userToAdd)) {
            throw new DuplicateResourceException(messageService.getMessage("error.workspace.already.member"));
        }

        WorkspaceMember newMember = WorkspaceMember.builder()
                .workspace(workspace)
                .user(userToAdd)
                .role(role)
                .build();

        workspaceMemberRepository.save(newMember);
    }

    @Transactional
    public void respondToInvitation(Long invitationId, boolean accept) {
        User currentUser = getCurrentUser();
        WorkspaceInvitation invitation = workspaceInvitationRepository.findById(invitationId)
                .orElseThrow(() -> new ResourceNotFoundException(messageService.getMessage("error.resource.notfound")));

        if (!invitation.getInvitedUser().equals(currentUser)) {
            throw new ForbiddenException(messageService.getMessage("error.workspace.invitation.only.own"));
        }

        if (invitation.getStatus() != WorkspaceInvitation.InvitationStatus.PENDING) {
            throw new InvalidFormatException(messageService.getMessage("error.workspace.invitation.already.responded"));
        }

        invitation.setRespondedAt(java.time.LocalDateTime.now());

        if (accept) {
            invitation.setStatus(WorkspaceInvitation.InvitationStatus.ACCEPTED);

            // Get workspace directly without access check since user is being invited
            Workspace workspace = invitation.getWorkspace();

            // Validate role from invitation
            RoleEnum proposedRole = invitation.getProposedRole();
            if (proposedRole == null) {
                proposedRole = RoleEnum.MEMBER; // Default to MEMBER if null
            }

            // Check if user is not already a member
            if (!workspaceMemberRepository.existsByWorkspaceAndUser(workspace, currentUser)) {
                // Add user to workspace directly
                WorkspaceMember newMember = WorkspaceMember.builder()
                        .workspace(workspace)
                        .user(currentUser)
                        .role(proposedRole)
                        .build();

                workspaceMemberRepository.save(newMember);
            }

            // Notify workspace members of new joinee
            notifier.notifyMembersOfNewJoinee(workspace, currentUser);
        } else {
            invitation.setStatus(WorkspaceInvitation.InvitationStatus.DECLINED);
        }

        workspaceInvitationRepository.save(invitation);
    }

    public List<WorkspaceInvitationDTO> getPendingInvitations() {
        User currentUser = getCurrentUser();
        List<WorkspaceInvitation> invitations = workspaceInvitationRepository
                .findByInvitedUserAndStatus(currentUser, WorkspaceInvitation.InvitationStatus.PENDING);

        return invitations.stream()
                .map(this::convertToDTO)
                .toList();
    }

    private WorkspaceInvitationDTO convertToDTO(WorkspaceInvitation invitation) {
        return WorkspaceInvitationDTO.builder()
                .id(invitation.getId())
                .workspaceId(invitation.getWorkspace().getId())
                .workspaceName(invitation.getWorkspace().getName())
                .inviterName(invitation.getInviter().getFirstName() + " " + invitation.getInviter().getLastName())
                .inviterEmail(invitation.getInviter().getEmail())
                .proposedRole(invitation.getProposedRole())
                .status(invitation.getStatus())
                .createdAt(invitation.getCreatedAt())
                .respondedAt(invitation.getRespondedAt())
                .build();
    }

    public void removeMemberFromWorkspace(Long workspaceId, User userToRemove) {
        Workspace workspace = getWorkspaceById(workspaceId);
        User requestingUser = getCurrentUser();
        if (!canUserManageWorkspace(workspace)) {
            throw new ForbiddenException(messageService.getMessage("error.workspace.remove.no.permission"));
        }

        if (workspace.getOwner().equals(userToRemove)) {
            throw new ForbiddenException(messageService.getMessage("error.workspace.remove.owner"));
        }

        Optional<WorkspaceMember> memberToRemove = workspaceMemberRepository.findByWorkspaceAndUser(workspace, userToRemove);

        if (memberToRemove.isPresent()) {
            workspaceMemberRepository.delete(memberToRemove.get());
        } else {
            throw new InvalidFormatException(messageService.getMessage("error.workspace.member.not.found"));
        }
    }

    public void updateMemberRole(Long workspaceId, User userToUpdate, RoleEnum newRole) {
        Workspace workspace = getWorkspaceById(workspaceId);
        User requestingUser = getCurrentUser();
        if (!canUserManageWorkspace(workspace)) {
            throw new ForbiddenException(messageService.getMessage("error.workspace.role.no.permission"));
        }

        if (workspace.getOwner().equals(userToUpdate)) {
            throw new ForbiddenException(messageService.getMessage("error.workspace.role.cannot.change.owner"));
        }

        int updatedRows = workspaceMemberRepository.updateMemberRole(workspace, userToUpdate, newRole);

        if (updatedRows == 0) {
            throw new InvalidFormatException(messageService.getMessage("error.workspace.member.not.active"));
        }
    }
    // endregion

    // region VALIDATION
    public boolean canUserAccessWorkspace(Workspace workspace) {
        User user = getCurrentUser();
        return workspace.getOwner().equals(user) ||
                workspaceMemberRepository.existsByWorkspaceAndUser(workspace, user);
    }

    public boolean canUserManageWorkspace(Workspace workspace) {
        User user = getCurrentUser();
        if (workspace.getOwner().equals(user)) {
            return true;
        }
        RoleEnum userRole = getUserRoleInWorkspace(workspace, user);
        return userRole == RoleEnum.ADMIN || userRole == RoleEnum.OWNER;
    }

    public RoleEnum getUserRoleInWorkspace(Workspace workspace, User user) {
        if (workspace.getOwner().equals(user)) {
            return RoleEnum.OWNER;
        }

        return workspaceMemberRepository.findByWorkspaceAndUser(workspace, user)
                .map(WorkspaceMember::getRole)
                .orElse(null);
    }
    // endregion

    // region INVITE CODE

    public void joinWorkspaceByInviteCode(String inviteCode) {
        User user = getCurrentUser();
        Workspace workspace = workspaceRepository.findByInviteCode(inviteCode)
                .orElseThrow(() -> new InvalidFormatException(messageService.getMessage("error.workspace.invalid.invitecode")));

        if (workspaceMemberRepository.existsByWorkspaceAndUser(workspace, user) || workspace.getOwner().equals(user)) {
            throw new DuplicateResourceException(messageService.getMessage("error.workspace.join.already.member"));
        }

        WorkspaceMember newMember = WorkspaceMember.builder()
                .workspace(workspace)
                .user(user)
                .role(RoleEnum.MEMBER)
                .build();

        workspaceMemberRepository.save(newMember);

        // CRITICAL FIX: Mark any pending invitations for this user+workspace as ACCEPTED
        // This ensures invites disappear from dashboard after joining via email link
        List<WorkspaceInvitation> pendingInvitations = workspaceInvitationRepository
                .findByWorkspaceAndInvitedUserAndStatus(workspace, user, WorkspaceInvitation.InvitationStatus.PENDING);

        for (WorkspaceInvitation invitation : pendingInvitations) {
            invitation.setStatus(WorkspaceInvitation.InvitationStatus.ACCEPTED);
            invitation.setRespondedAt(java.time.LocalDateTime.now());
            workspaceInvitationRepository.save(invitation);
        }

        notifier.notifyMembersOfNewJoinee(workspace, user);
    }


    public String generateNewInviteCode(Long workspaceId) {
        Workspace workspace = getWorkspaceById(workspaceId);

        if (!canUserManageWorkspace(workspace)) {
            throw new ForbiddenException(messageService.getMessage("error.workspace.invitecode.no.permission"));
        }

        String newInviteCode = generateInviteCode();
        workspace.setInviteCode(newInviteCode);
        workspaceRepository.save(workspace);

        return newInviteCode;
    }

    private String generateInviteCode() {
        String code;
        do {
            code = UUID.randomUUID().toString().substring(0, 8).toUpperCase();
        } while (workspaceRepository.existsByInviteCode(code));

        return code;
    }

    public String getWorkspaceInviteCode(Long workspaceId) {
        User currentUser = getCurrentUser();
        Workspace workspace = getWorkspaceById(workspaceId);

        if (!canUserManageWorkspace(workspace)) {
            throw new ForbiddenException(messageService.getMessage("error.workspace.invitecode.view.no.permission"));
        }

        return workspace.getInviteCode();
    }

    public List<WorkspaceMembersResponseDTO> getWorkspaceMembers(Long workspaceId) {
        User currentUser = getCurrentUser();
        Workspace workspace = getWorkspaceById(workspaceId);

        if (!canUserAccessWorkspace(workspace)) {
            throw new ForbiddenException(messageService.getMessage("error.workspace.access.denied"));
        }

        return workspace.getMembers().stream()
                .map(this::convertToWorkspaceMemberResponseDTO)
                .collect(Collectors.toList());
    }
    // endregion

    // region PRIVATE FUNCTIONS
    private WorkspaceResponseDTO convertToWorkspaceResponseDTO(Workspace workspace) {
        WorkspaceResponseDTO workspaceResponseDTO = new WorkspaceResponseDTO();
        workspaceResponseDTO.setName(workspace.getName());
        workspaceResponseDTO.setDescription(workspace.getDescription());
        workspaceResponseDTO.setInviteCode(workspace.getInviteCode());
        workspaceResponseDTO.setCreatedAt(workspace.getCreatedAt());
        workspaceResponseDTO.setUpdatedAt(workspace.getUpdatedAt());
        return workspaceResponseDTO;
    }

    private WorkspaceSummaryDTO convertToWorkspaceSummaryDTO(Workspace workspace) {
        WorkspaceSummaryDTO workspaceSummaryDTO = new WorkspaceSummaryDTO();
        workspaceSummaryDTO.setName(workspace.getName());
        workspaceSummaryDTO.setDescription(workspace.getDescription());
        workspaceSummaryDTO.setCreatedAt(workspace.getCreatedAt());
        workspaceSummaryDTO.setOwnerName(workspace.getOwner().getFirstName() + " " + workspace.getOwner().getLastName());
        workspaceSummaryDTO.setMemberCount(workspace.getMembers().size());
        workspaceSummaryDTO.setTaskCount(taskRepository.countByWorkspace(workspace).intValue());
        return workspaceSummaryDTO;
    }

    private User getCurrentUser() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        String email = authentication.getName();
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException(messageService.getMessage("error.user.notfound")));
    }

    private WorkspaceMembersResponseDTO convertToWorkspaceMemberResponseDTO(WorkspaceMember member) {
        WorkspaceMembersResponseDTO dto = new WorkspaceMembersResponseDTO();
        dto.setId(member.getId());
        dto.setUser(convertToUserSummaryDTO(member.getUser()));
        dto.setRole(member.getRole());
        dto.setJoinedAt(member.getJoinedAt());
        dto.setOwner(member.getRole() == RoleEnum.OWNER);
        return dto;
    }

    private UserSummaryDTO convertToUserSummaryDTO(User user) {
        UserSummaryDTO dto = new UserSummaryDTO();
        dto.setId(user.getId());
        dto.setUsername(user.getUsername());
        dto.setFirstName(user.getFirstName());
        dto.setLastName(user.getLastName());
        dto.setEmail(user.getEmail());
        return dto;
    }
    //endregion
}