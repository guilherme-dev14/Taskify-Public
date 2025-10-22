package com.taskifyApplication.model;

import java.util.Arrays;
import java.util.List;

/**
 * Enum representing common task status types with their variants across different languages.
 * This helps avoid magic strings scattered throughout the codebase.
 */
public enum TaskStatusType {
    COMPLETED(List.of("COMPLETED", "DONE", "CONCLUÍDO", "CONCLUIDO", "FINALIZADO")),
    IN_PROGRESS(List.of("IN_PROGRESS", "EM PROGRESSO", "DOING", "FAZENDO")),
    TODO(List.of("TODO", "NEW", "NOVO", "A FAZER", "PENDING")),
    CANCELLED(List.of("CANCELLED", "CANCELED", "CANCELADO"));

    private final List<String> variants;

    TaskStatusType(List<String> variants) {
        this.variants = variants;
    }

    /**
     * Check if a status name matches any variant of this type (case-insensitive).
     *
     * @param statusName The status name to check
     * @return true if the status name matches any variant
     */
    public boolean matches(String statusName) {
        if (statusName == null) {
            return false;
        }
        return variants.stream()
                .anyMatch(variant -> variant.equalsIgnoreCase(statusName));
    }

    /**
     * Get all variants for this status type.
     *
     * @return List of all variant names
     */
    public List<String> getVariants() {
        return variants;
    }

    /**
     * Get the primary (first) variant name for this status type.
     *
     * @return The primary variant name
     */
    public String getPrimaryName() {
        return variants.get(0);
    }

    /**
     * Find the TaskStatusType that matches the given status name.
     *
     * @param statusName The status name to match
     * @return The matching TaskStatusType or null if no match found
     */
    public static TaskStatusType fromStatusName(String statusName) {
        if (statusName == null) {
            return null;
        }
        return Arrays.stream(values())
                .filter(type -> type.matches(statusName))
                .findFirst()
                .orElse(null);
    }

    /**
     * Check if a status name represents a completed status.
     *
     * @param statusName The status name to check
     * @return true if the status is a completed status
     */
    public static boolean isCompleted(String statusName) {
        return COMPLETED.matches(statusName);
    }

    /**
     * Check if a status name represents an in-progress status.
     *
     * @param statusName The status name to check
     * @return true if the status is an in-progress status
     */
    public static boolean isInProgress(String statusName) {
        return IN_PROGRESS.matches(statusName);
    }

    /**
     * Check if a status name represents a todo/pending status.
     *
     * @param statusName The status name to check
     * @return true if the status is a todo status
     */
    public static boolean isTodo(String statusName) {
        return TODO.matches(statusName);
    }

    /**
     * Check if a status name represents a cancelled status.
     *
     * @param statusName The status name to check
     * @return true if the status is a cancelled status
     */
    public static boolean isCancelled(String statusName) {
        return CANCELLED.matches(statusName);
    }
}
