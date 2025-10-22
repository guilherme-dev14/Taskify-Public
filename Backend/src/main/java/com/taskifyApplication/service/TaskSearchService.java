package com.taskifyApplication.service;

import com.taskifyApplication.dto.TaskDto.AdvancedSearchDTO;
import com.taskifyApplication.dto.TaskDto.TaskSummaryDTO;
import com.taskifyApplication.dto.common.PageResponse;
import com.taskifyApplication.model.Task;
import com.taskifyApplication.model.User;
import jakarta.persistence.EntityManager;
import jakarta.persistence.TypedQuery;
import jakarta.persistence.criteria.*;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

/**
 * Service for advanced task search using JPA Criteria API.
 * This provides a type-safe alternative to string concatenation in queries.
 */
@Service
@RequiredArgsConstructor
public class TaskSearchService {

    private final EntityManager entityManager;
    private final TaskService taskService;

    /**
     * Perform advanced search using JPA Criteria API for better type safety.
     * This replaces the string concatenation approach with a proper Criteria builder.
     *
     * @param searchDTO The search criteria
     * @param pageable  Pagination information
     * @param currentUser The current authenticated user
     * @return Paginated search results
     */
    public PageResponse<TaskSummaryDTO> advancedSearchWithCriteria(AdvancedSearchDTO searchDTO, Pageable pageable, User currentUser) {
        CriteriaBuilder cb = entityManager.getCriteriaBuilder();

        // Main query for results
        CriteriaQuery<Task> query = cb.createQuery(Task.class);
        Root<Task> taskRoot = query.from(Task.class);

        // Joins
        Join<Object, Object> workspaceJoin = taskRoot.join("workspace");
        Join<Object, Object> memberJoin = workspaceJoin.join("workspaceMembers", JoinType.LEFT);

        List<Predicate> predicates = buildPredicates(cb, taskRoot, workspaceJoin, memberJoin, searchDTO, currentUser);

        query.select(taskRoot)
             .distinct(true)
             .where(cb.and(predicates.toArray(new Predicate[0])))
             .orderBy(cb.desc(taskRoot.get("createdAt")));

        // Execute main query with pagination
        TypedQuery<Task> typedQuery = entityManager.createQuery(query);
        typedQuery.setFirstResult((int) pageable.getOffset());
        typedQuery.setMaxResults(pageable.getPageSize());

        List<Task> tasks = typedQuery.getResultList();

        // Count query
        CriteriaQuery<Long> countQuery = cb.createQuery(Long.class);
        Root<Task> countRoot = countQuery.from(Task.class);
        Join<Object, Object> countWorkspaceJoin = countRoot.join("workspace");
        Join<Object, Object> countMemberJoin = countWorkspaceJoin.join("workspaceMembers", JoinType.LEFT);

        List<Predicate> countPredicates = buildPredicates(cb, countRoot, countWorkspaceJoin, countMemberJoin, searchDTO, currentUser);

        countQuery.select(cb.countDistinct(countRoot))
                  .where(cb.and(countPredicates.toArray(new Predicate[0])));

        Long totalElements = entityManager.createQuery(countQuery).getSingleResult();

        // Convert to DTOs
        List<TaskSummaryDTO> taskSummaryDTOs = tasks.stream()
                .map(taskService::convertToTaskSummaryDto)
                .collect(Collectors.toList());

        int totalPages = (int) Math.ceil((double) totalElements / pageable.getPageSize());

        return new PageResponse<>(
                taskSummaryDTOs,
                pageable.getPageNumber(),
                pageable.getPageSize(),
                totalElements,
                totalPages,
                pageable.getPageNumber() == 0,
                pageable.getPageNumber() >= (totalPages - 1),
                taskSummaryDTOs.isEmpty()
        );
    }

    /**
     * Build predicates for the search query.
     * This centralizes the predicate building logic for reuse in both main and count queries.
     */
    private List<Predicate> buildPredicates(CriteriaBuilder cb, Root<Task> taskRoot,
                                           Join<Object, Object> workspaceJoin,
                                           Join<Object, Object> memberJoin,
                                           AdvancedSearchDTO searchDTO,
                                           User currentUser) {
        List<Predicate> predicates = new ArrayList<>();

        // User access check
        predicates.add(cb.or(
            cb.equal(workspaceJoin.get("owner"), currentUser),
            cb.equal(memberJoin.get("user"), currentUser)
        ));

        // Search term (title or description)
        if (searchDTO.getSearchTerm() != null && !searchDTO.getSearchTerm().trim().isEmpty()) {
            String searchPattern = "%" + searchDTO.getSearchTerm().trim().toLowerCase() + "%";
            predicates.add(cb.or(
                cb.like(cb.lower(taskRoot.get("title")), searchPattern),
                cb.like(cb.lower(taskRoot.get("description")), searchPattern)
            ));
        }

        // Workspace filter
        if (searchDTO.getWorkspaceIds() != null && !searchDTO.getWorkspaceIds().isEmpty()) {
            predicates.add(taskRoot.get("workspace").get("id").in(searchDTO.getWorkspaceIds()));
        }

        // Status filter
        if (searchDTO.getStatusesId() != null && !searchDTO.getStatusesId().isEmpty()) {
            predicates.add(taskRoot.get("status").in(searchDTO.getStatusesId()));
        }

        // Priority filter
        if (searchDTO.getPriorities() != null && !searchDTO.getPriorities().isEmpty()) {
            predicates.add(taskRoot.get("priority").in(searchDTO.getPriorities()));
        }

        // Category filter
        if (searchDTO.getCategoryIds() != null && !searchDTO.getCategoryIds().isEmpty()) {
            Join<Object, Object> categoryJoin = taskRoot.join("categories", JoinType.LEFT);
            predicates.add(categoryJoin.get("id").in(searchDTO.getCategoryIds()));
        }

        // Due date range
        if (searchDTO.getDueDateFrom() != null) {
            predicates.add(cb.greaterThanOrEqualTo(taskRoot.get("dueDate"), searchDTO.getDueDateFrom()));
        }
        if (searchDTO.getDueDateTo() != null) {
            predicates.add(cb.lessThanOrEqualTo(taskRoot.get("dueDate"), searchDTO.getDueDateTo()));
        }

        // Created date range
        if (searchDTO.getCreatedDateFrom() != null) {
            predicates.add(cb.greaterThanOrEqualTo(taskRoot.get("createdAt"), searchDTO.getCreatedDateFrom()));
        }
        if (searchDTO.getCreatedDateTo() != null) {
            predicates.add(cb.lessThanOrEqualTo(taskRoot.get("createdAt"), searchDTO.getCreatedDateTo()));
        }

        // Has attachments
        if (searchDTO.getHasAttachments() != null && searchDTO.getHasAttachments()) {
            Join<Object, Object> attachmentJoin = taskRoot.join("attachments", JoinType.LEFT);
            predicates.add(cb.isNotNull(attachmentJoin.get("id")));
        }

        // Has subtasks
        if (searchDTO.getHasSubtasks() != null && searchDTO.getHasSubtasks()) {
            Join<Object, Object> subtaskJoin = taskRoot.join("subtasks", JoinType.LEFT);
            predicates.add(cb.isNotNull(subtaskJoin.get("id")));
        }

        // Is overdue
        if (searchDTO.getIsOverdue() != null && searchDTO.getIsOverdue()) {
            predicates.add(cb.lessThan(taskRoot.get("dueDate"), LocalDateTime.now()));
            predicates.add(cb.notEqual(taskRoot.get("status"), "COMPLETED"));
        }

        return predicates;
    }
}
