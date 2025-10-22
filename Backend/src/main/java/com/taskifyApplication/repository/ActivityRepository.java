package com.taskifyApplication.repository;

import com.taskifyApplication.model.Activity;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface ActivityRepository extends JpaRepository<Activity, Long> {

    @Query("SELECT a FROM Activity a JOIN FETCH a.user ORDER BY a.createdAt DESC")
    Page<Activity> findAllByOrderByCreatedAtDesc(Pageable pageable);

    @Query("SELECT a FROM Activity a JOIN FETCH a.user WHERE a.user.id = :userId ORDER BY a.createdAt DESC")
    Page<Activity> findByUserIdOrderByCreatedAtDesc(@Param("userId") Long userId, Pageable pageable);

    @Query("SELECT a FROM Activity a JOIN FETCH a.user WHERE a.workspace.id = :workspaceId ORDER BY a.createdAt DESC")
    Page<Activity> findByWorkspaceIdOrderByCreatedAtDesc(@Param("workspaceId") Long workspaceId, Pageable pageable);

    @Query("SELECT a FROM Activity a JOIN FETCH a.user WHERE a.user.id = :userId AND a.workspace.id = :workspaceId ORDER BY a.createdAt DESC")
    Page<Activity> findByUserIdAndWorkspaceIdOrderByCreatedAtDesc(@Param("userId") Long userId, @Param("workspaceId") Long workspaceId, Pageable pageable);

    void deleteByWorkspaceId(Long workspaceId);

    @Query("SELECT a FROM Activity a JOIN FETCH a.user WHERE a.createdAt BETWEEN :startDate AND :endDate ORDER BY a.createdAt DESC")
    Page<Activity> findByCreatedAtBetween(@Param("startDate") LocalDateTime startDate,
                                         @Param("endDate") LocalDateTime endDate,
                                         Pageable pageable);

    @Query("SELECT a FROM Activity a JOIN FETCH a.user WHERE a.workspace.id = :workspaceId AND a.createdAt BETWEEN :startDate AND :endDate ORDER BY a.createdAt DESC")
    Page<Activity> findByWorkspaceIdAndCreatedAtBetween(@Param("workspaceId") Long workspaceId,
                                                       @Param("startDate") LocalDateTime startDate,
                                                       @Param("endDate") LocalDateTime endDate,
                                                       Pageable pageable);

    @Query("SELECT a FROM Activity a JOIN FETCH a.user WHERE a.user.id = :userId AND a.createdAt BETWEEN :startDate AND :endDate ORDER BY a.createdAt DESC")
    Page<Activity> findByUserIdAndCreatedAtBetween(@Param("userId") Long userId,
                                                  @Param("startDate") LocalDateTime startDate,
                                                  @Param("endDate") LocalDateTime endDate,
                                                  Pageable pageable);

    @Query("SELECT a FROM Activity a JOIN FETCH a.user WHERE a.type = :type ORDER BY a.createdAt DESC")
    Page<Activity> findByTypeOrderByCreatedAtDesc(@Param("type") String type, Pageable pageable);

    @Query("SELECT a FROM Activity a JOIN FETCH a.user WHERE a.task.id = :taskId ORDER BY a.createdAt DESC")
    List<Activity> findByTaskIdOrderByCreatedAtDesc(@Param("taskId") Long taskId);

    @Query("SELECT COUNT(a) FROM Activity a WHERE a.type = :type AND a.createdAt BETWEEN :startDate AND :endDate")
    Long countByTypeAndCreatedAtBetween(@Param("type") String type,
                                       @Param("startDate") LocalDateTime startDate,
                                       @Param("endDate") LocalDateTime endDate);

    @Query("SELECT a FROM Activity a JOIN FETCH a.user ORDER BY a.createdAt DESC LIMIT :limit")
    List<Activity> findRecentActivities(@Param("limit") int limit);

    void deleteByUserId(Long userId);
}