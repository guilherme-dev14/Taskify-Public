package com.taskifyApplication.service;

import com.taskifyApplication.dto.TaskStatusDto.TaskStatusDTO;
import com.taskifyApplication.dto.TimeTrackingDto.*;
import com.taskifyApplication.dto.TaskDto.TaskResponseDTO;
import com.taskifyApplication.dto.UserDto.UserDTO;
import com.taskifyApplication.exception.BadRequestException;
import com.taskifyApplication.exception.ForbiddenException;
import com.taskifyApplication.exception.ResourceNotFoundException;
import com.taskifyApplication.model.TaskStatus;
import com.taskifyApplication.model.TimeTracking;
import com.taskifyApplication.model.Task;
import com.taskifyApplication.model.User;
import com.taskifyApplication.repository.TimeTrackingRepository;
import com.taskifyApplication.repository.TaskRepository;
import com.taskifyApplication.repository.UserRepository;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.annotation.Isolation;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class TimeTrackingService {


    private final TimeTrackingRepository timeTrackingRepository;
    

    private final TaskRepository taskRepository;
    

    private final UserRepository userRepository;
    

    private final ValidationService validationService;


    private final MessageService messageService;

    @Transactional(isolation = Isolation.SERIALIZABLE)
    public TimeTrackingResponseDTO startTracking(TimeTrackingRequestDTO request) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        String userEmail = auth.getName();
        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        Task task = taskRepository.findById(request.getTaskId())
                .orElseThrow(() -> new ResourceNotFoundException("Task not found"));

        if (!hasAccessToWorkspace(user, task.getWorkspace().getId())) {
            throw new ForbiddenException(messageService.getMessage("error.timetracking.workspace.no.access"));
        }

        stopAllActiveSessionsForUser(user.getId());

        String sanitizedDescription = validationService.sanitizeHtml(request.getDescription());

        TimeTracking timeTracking = TimeTracking.builder()
                .task(task)
                .user(user)
                .startTime(OffsetDateTime.now())
                .description(sanitizedDescription)
                .isActive(true)
                .build();

        timeTracking = timeTrackingRepository.save(timeTracking);
        return convertToResponseDTO(timeTracking);
    }

    @Transactional
    public TimeTrackingResponseDTO stopTracking(Long timeTrackingId) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        String userEmail = auth.getName();
        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        TimeTracking timeTracking = timeTrackingRepository.findById(timeTrackingId)
                .orElseThrow(() -> new ResourceNotFoundException("Time tracking session not found"));

        if (!timeTracking.getUser().getId().equals(user.getId())) {
            throw new ForbiddenException(messageService.getMessage("error.timetracking.access.denied"));
        }

        if (!timeTracking.getIsActive()) {
            throw new BadRequestException("Session is already stopped");
        }

        timeTracking.setEndTime(OffsetDateTime.now());
        timeTracking.setIsActive(false);
        
        timeTracking = timeTrackingRepository.save(timeTracking);
        return convertToResponseDTO(timeTracking);
    }

    @Transactional(readOnly = true)
    public List<TimeTrackingResponseDTO> getTimeTrackingEntries(Long taskId) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        String userEmail = auth.getName();
        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        Task task = taskRepository.findById(taskId)
                .orElseThrow(() -> new ResourceNotFoundException("Task not found"));

        if (!hasAccessToWorkspace(user, task.getWorkspace().getId())) {
            throw new ForbiddenException(messageService.getMessage("error.timetracking.workspace.no.access"));
        }

        List<TimeTracking> entries = timeTrackingRepository.findByTaskIdOrderByCreatedAtDesc(taskId);
        return entries.stream()
                .map(this::convertToResponseDTO)
                .collect(Collectors.toList());
    }

    @Transactional
    public TimeTrackingResponseDTO updateTimeTracking(Long timeTrackingId, TimeTrackingUpdateDTO updateDTO) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        String userEmail = auth.getName();
        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        TimeTracking timeTracking = timeTrackingRepository.findById(timeTrackingId)
                .orElseThrow(() -> new ResourceNotFoundException("Time tracking session not found"));

        if (!timeTracking.getUser().getId().equals(user.getId())) {
            throw new ForbiddenException(messageService.getMessage("error.timetracking.access.denied"));
        }

        if (updateDTO.getStartTime() != null) {
            timeTracking.setStartTime(updateDTO.getStartTime());
        }
        
        if (updateDTO.getEndTime() != null) {
            timeTracking.setEndTime(updateDTO.getEndTime());
            timeTracking.setIsActive(false);
        }
        
        if (updateDTO.getDescription() != null) {
            String sanitizedDescription = validationService.sanitizeHtml(updateDTO.getDescription());
            timeTracking.setDescription(sanitizedDescription);
        }

        timeTracking = timeTrackingRepository.save(timeTracking);
        return convertToResponseDTO(timeTracking);
    }

    @Transactional
    public void deleteTimeTracking(Long timeTrackingId) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        String userEmail = auth.getName();
        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        TimeTracking timeTracking = timeTrackingRepository.findById(timeTrackingId)
                .orElseThrow(() -> new ResourceNotFoundException("Time tracking session not found"));

        if (!timeTracking.getUser().getId().equals(user.getId())) {
            throw new ForbiddenException(messageService.getMessage("error.timetracking.access.denied"));
        }

        timeTrackingRepository.delete(timeTracking);
    }

    @Transactional(readOnly = true)
    public TimeTrackingSummaryDTO getTotalTimeSpent(Long taskId) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        String userEmail = auth.getName();
        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        Task task = taskRepository.findById(taskId)
                .orElseThrow(() -> new ResourceNotFoundException("Task not found"));

        if (!hasAccessToWorkspace(user, task.getWorkspace().getId())) {
            throw new ForbiddenException(messageService.getMessage("error.timetracking.workspace.no.access"));
        }

        Integer totalMinutes = timeTrackingRepository.getTotalDurationByTask(taskId);
        List<TimeTracking> allEntries = timeTrackingRepository.findByTaskIdOrderByCreatedAtDesc(taskId);
        int sessionsCount = allEntries.size();
        int activeSessionsCount = (int) allEntries.stream().filter(TimeTracking::getIsActive).count();

        return new TimeTrackingSummaryDTO(totalMinutes, sessionsCount, activeSessionsCount);
    }

    @Transactional(readOnly = true)
    public List<TimeTrackingResponseDTO> getActiveSessionsForUser() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        String userEmail = auth.getName();
        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        List<TimeTracking> activeSessions = timeTrackingRepository.findActiveSessionsByUser(user.getId());
        return activeSessions.stream()
                .map(this::convertToResponseDTO)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<TimeTrackingResponseDTO> getUserTimeTrackingHistory(OffsetDateTime startDate, OffsetDateTime endDate) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        String userEmail = auth.getName();
        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        OffsetDateTime start = startDate != null ? startDate : OffsetDateTime.now().minusDays(30);
        OffsetDateTime end = endDate != null ? endDate : OffsetDateTime.now();

        List<TimeTracking> history = timeTrackingRepository.findByUserAndDateRange(user.getId(), start, end);
        return history.stream()
                .map(this::convertToResponseDTO)
                .collect(Collectors.toList());
    }

    @Transactional
    private void stopAllActiveSessionsForUser(Long userId) {
        List<TimeTracking> activeSessions = timeTrackingRepository.findActiveSessionsByUser(userId);
        for (TimeTracking session : activeSessions) {
            session.setEndTime(OffsetDateTime.now());
            session.setIsActive(false);
            timeTrackingRepository.save(session);
        }
    }
    public TaskStatusDTO convertToTaskStatusDto(TaskStatus status) {
        TaskStatusDTO taskStatusDTO = new TaskStatusDTO();
        taskStatusDTO.setColor(status.getColor());
        taskStatusDTO.setName(status.getName());
        taskStatusDTO.setId(status.getId());
        return taskStatusDTO;
    }
    private boolean hasAccessToWorkspace(User user, Long workspaceId) {
        return user.getWorkspaceMemberships().stream()
                .anyMatch(membership -> membership.getWorkspace().getId().equals(workspaceId));
    }

    private TimeTrackingResponseDTO convertToResponseDTO(TimeTracking timeTracking) {
        TimeTrackingResponseDTO dto = new TimeTrackingResponseDTO();
        dto.setId(timeTracking.getId());
        dto.setStartTime(timeTracking.getStartTime());
        dto.setEndTime(timeTracking.getEndTime());
        dto.setDuration(timeTracking.getDuration());
        dto.setDescription(timeTracking.getDescription());
        dto.setIsActive(timeTracking.getIsActive());
        dto.setCreatedAt(timeTracking.getCreatedAt());
        dto.setUpdatedAt(timeTracking.getUpdatedAt());
        dto.setFormattedDuration(timeTracking.getFormattedDuration());
        dto.setCurrentDuration(timeTracking.getCurrentDuration());

        TaskResponseDTO taskDto = new TaskResponseDTO();
        taskDto.setId(timeTracking.getTask().getId());
        taskDto.setTitle(timeTracking.getTask().getTitle());
        taskDto.setStatus(convertToTaskStatusDto(timeTracking.getTask().getStatus()));
        taskDto.setPriority(timeTracking.getTask().getPriority());
        dto.setTask(taskDto);

        UserDTO userDto = new UserDTO();
        userDto.setId(timeTracking.getUser().getId());
        userDto.setUsername(timeTracking.getUser().getUsername());
        userDto.setFirstName(timeTracking.getUser().getFirstName());
        userDto.setLastName(timeTracking.getUser().getLastName());
        userDto.setEmail(timeTracking.getUser().getEmail());
        dto.setUser(userDto);

        return dto;
    }
}