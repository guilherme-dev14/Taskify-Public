package com.taskifyApplication.repository;


import com.taskifyApplication.model.RoleEnum;
import com.taskifyApplication.model.WorkspaceMember;
import com.taskifyApplication.model.Workspace;
import com.taskifyApplication.model.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;

@Repository
public interface WorkspaceMemberRepository extends JpaRepository<WorkspaceMember, Long> {

    Optional<WorkspaceMember> findByWorkspaceAndUser(Workspace workspace, User user);

    // CRITICAL FIX: Use JOIN FETCH to eagerly load User to prevent LazyInitializationException
    // This is essential for account deletion where User entities are accessed outside session
    @Query("SELECT wm FROM WorkspaceMember wm JOIN FETCH wm.user WHERE wm.workspace = :workspace")
    List<WorkspaceMember> findByWorkspace(@Param("workspace") Workspace workspace);

    @Query("SELECT wm FROM WorkspaceMember wm JOIN FETCH wm.user WHERE wm.workspace = :workspace AND wm.role = :role")
    List<WorkspaceMember> findByWorkspaceAndRole(@Param("workspace") Workspace workspace, @Param("role") RoleEnum role);

    boolean existsByWorkspaceAndUser(Workspace workspace, User user);

    @Transactional
    void deleteByUser(User user);
    @Modifying
    @Query("UPDATE WorkspaceMember wm SET wm.role = :newRole WHERE wm.workspace = :workspace AND wm.user = :user")
    int updateMemberRole(@Param("workspace") Workspace workspace, @Param("user") User user, @Param("newRole") RoleEnum newRole);

}
