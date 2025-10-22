package com.taskifyApplication.dto.NotificationDto;

import com.taskifyApplication.model.Notification;
import lombok.*;

import java.time.OffsetDateTime;
import java.util.Map;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class NotificationDTO {

    private Long id;
    private String type;
    private String title;
    private String message;
    private Boolean read;
    private OffsetDateTime createdAt;
    private String actionUrl;
    private Map<String, String> metadata;

    // Optional related entity IDs
    private Long workspaceId;
    private String workspaceName;
    private Long taskId;
    private String taskTitle;

    public static NotificationDTO fromEntity(Notification notification) {
        NotificationDTOBuilder builder = NotificationDTO.builder()
                .id(notification.getId())
                .type(notification.getType().name())
                .title(notification.getTitle())
                .message(notification.getMessage())
                .read(notification.getRead())
                .createdAt(notification.getCreatedAt())
                .actionUrl(notification.getActionUrl())
                .metadata(notification.getMetadata());

        // Safely handle lazy-loaded workspace
        try {
            if (notification.getWorkspace() != null) {
                builder.workspaceId(notification.getWorkspace().getId())
                       .workspaceName(notification.getWorkspace().getName());
            }
        } catch (Exception e) {
            // Ignore lazy loading exceptions
        }

        // Safely handle lazy-loaded task
        try {
            if (notification.getTask() != null) {
                builder.taskId(notification.getTask().getId())
                       .taskTitle(notification.getTask().getTitle());
            }
        } catch (Exception e) {
            // Ignore lazy loading exceptions
        }

        return builder.build();
    }
}
