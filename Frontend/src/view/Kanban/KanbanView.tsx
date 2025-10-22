import { logger } from "../../utils/logger";
import React, { useState, useEffect, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  PlusIcon,
  MagnifyingGlassIcon,
  BuildingOfficeIcon,
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  XMarkIcon,
  CheckIcon,
  TrashIcon,
  Squares2X2Icon,
  SparklesIcon,
} from "@heroicons/react/24/outline";
import { ConfirmationModal } from "../../components/Modals/ConfirmationModal";
import type { ICreateTaskRequest, ITask } from "../../types/task.types";
import type { IWorkspaceName } from "../../types/workspace.types";
import { taskService } from "../../services/Tasks/task.service";
import { workspaceService } from "../../services/Workspace/workspace.service";
import {
  taskStatusService,
  type ITaskStatus,
} from "../../services/Tasks/taskStatus.service";
import { NewTaskModal } from "../../components/Modals/NewTask";
import { formatDate } from "../../utils/dateUtils";
import { getPriorityTranslationKey } from "../../utils/priorityUtils";
import { useWebSocketEvent } from "../../hooks/useWebSocket";
import { useI18nTranslation, useLanguage } from "../../context/LanguageContext";
interface Column extends ITaskStatus {
  tasks: ITask[];
  isEditing?: boolean;
  isHovered?: boolean;
}

interface WorkspaceOption extends IWorkspaceName {
  id: number | string;
}

const COLORS = [
  { name: "Blue", value: "#3B82F6" },
  { name: "Green", value: "#10B981" },
  { name: "Yellow", value: "#F59E0B" },
  { name: "Red", value: "#EF4444" },
  { name: "Purple", value: "#8B5CF6" },
  { name: "Pink", value: "#EC4899" },
  { name: "Indigo", value: "#6366F1" },
  { name: "Teal", value: "#14B8A6" },
];

const KanbanView: React.FC = () => {
  const [columns, setColumns] = useState<Column[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedWorkspace, setSelectedWorkspace] = useState<number | null>(
    null
  );
  const [draggedTask, setDraggedTask] = useState<ITask | null>(null);
  const [workspaces, setWorkspaces] = useState<WorkspaceOption[]>([]);
  const [isWorkspaceDropdownOpen, setIsWorkspaceDropdownOpen] = useState(false);
  const [isNewTaskModalOpen, setIsNewTaskModalOpen] = useState(false);
  const [modalWorkspaceId, setModalWorkspaceId] = useState<number | undefined>(
    undefined
  );
  const { t } = useI18nTranslation();
  const { language } = useLanguage();
  const [modalColumnStatus, setModalColumnStatus] = useState<
    number | undefined
  >(undefined);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [editingColumn, setEditingColumn] = useState<number | null>(null);
  const [editingName, setEditingName] = useState("");
  const [showColorPicker, setShowColorPicker] = useState<number | null>(null);
  const [hoveredColumn, setHoveredColumn] = useState<number | null>(null);
  const [isAddingStatus, setIsAddingStatus] = useState<{
    after: number;
  } | null>(null);
  const [newStatusName, setNewStatusName] = useState("");
  const [newStatusColor, setNewStatusColor] = useState("#3B82F6");
  const [deleteConfirmation, setDeleteConfirmation] = useState<{
    isOpen: boolean;
    columnId: number | null;
  }>({ isOpen: false, columnId: null });
  const editInputRef = useRef<HTMLInputElement>(null);
  const newStatusInputRef = useRef<HTMLInputElement>(null);

  // Mapeamento de idioma para locale
  const getLocale = () => {
    const localeMap: Record<string, string> = {
      en: "en-US",
      pt: "pt-BR",
      fr: "fr-FR",
    };
    return localeMap[language] || "en-US";
  };

  const loadTasksForStatus = async (
    statusId: number,
    workspaceId?: number
  ) => {
    try {
      // CRITICAL FIX: Remove year/month params - Kanban should show ALL tasks regardless of dueDate
      const tasks = await taskService.getTasksByStatus(
        statusId,
        workspaceId
      );
      return tasks;
    } catch (error) {
      logger.error("Error loading tasks for status:", error);
      return [];
    }
  };
  // HIGH FIX: Add ref to track latest call and prevent race condition
  const loadTasksAbortControllerRef = useRef<AbortController | null>(null);

  const loadAllTasks = useCallback(
    async (workspaceId: number) => {
      if (!workspaceId) return;

      // HIGH FIX: Cancel previous request if still running
      if (loadTasksAbortControllerRef.current) {
        loadTasksAbortControllerRef.current.abort();
      }

      const abortController = new AbortController();
      loadTasksAbortControllerRef.current = abortController;

      setLoading(true);
      try {
        const statuses = await taskStatusService.getStatusesForWorkspace(
          workspaceId
        );

        // HIGH FIX: Check if request was aborted
        if (abortController.signal.aborted) return;

        const sortedStatuses = statuses.sort(
          (a, b) => (a.order || 0) - (b.order || 0)
        );

        // CRITICAL FIX: Removed year/month params - Kanban shows all tasks
        const columnsWithTasks = await Promise.all(
          sortedStatuses.map(async (status) => {
            const tasks = await loadTasksForStatus(
              status.id,
              workspaceId
            );
            return { ...status, tasks, isEditing: false, isHovered: false };
          })
        );

        // HIGH FIX: Check again before setting state
        if (!abortController.signal.aborted) {
          setColumns(columnsWithTasks);
        }
      } catch (error) {
        if (!abortController.signal.aborted) {
          logger.error("Error loading tasks:", error);
          setColumns([]);
        }
      } finally {
        if (!abortController.signal.aborted) {
          setLoading(false);
        }
      }
    },
    [currentDate]
  );

  // WebSocket integration for real-time updates
  const handleTaskUpdate = useCallback(() => {
    if (selectedWorkspace) {
      setTimeout(() => loadAllTasks(selectedWorkspace), 500);
    }
  }, [selectedWorkspace, loadAllTasks]);

  useWebSocketEvent("task:created", handleTaskUpdate);
  useWebSocketEvent("task:updated", handleTaskUpdate);
  useWebSocketEvent("task:deleted", handleTaskUpdate);

  useEffect(() => {
    const initializeOrUpdateKanban = async () => {
      if (workspaces.length === 0) {
        try {
          const userWorkspaces =
            await workspaceService.getWorkspacesFromUserList();
          setWorkspaces(userWorkspaces);
          if (userWorkspaces.length > 0) {
            const initialWorkspaceId = Number(userWorkspaces[0].id);
            setSelectedWorkspace(initialWorkspaceId);
            await loadAllTasks(initialWorkspaceId);
          }
        } catch (error) {
          logger.error("Error initializing Kanban:", error);
          setLoading(false);
        }
      } else if (selectedWorkspace) {
        await loadAllTasks(selectedWorkspace);
      }
    };

    initializeOrUpdateKanban();
  }, [selectedWorkspace, currentDate, workspaces.length, loadAllTasks]);

  useEffect(() => {
    if (editingColumn !== null && editInputRef.current) {
      editInputRef.current.focus();
      editInputRef.current.select();
    }
  }, [editingColumn]);

  useEffect(() => {
    if (isAddingStatus && newStatusInputRef.current) {
      newStatusInputRef.current.focus();
    }
  }, [isAddingStatus]);

  const handleEditColumn = async (columnId: number) => {
    const column = columns.find((c) => c.id === columnId);
    if (column) {
      setEditingColumn(columnId);
      setEditingName(column.name);
    }
  };

  const handleSaveColumnName = async () => {
    if (!editingColumn || selectedWorkspace === null) return;

    try {
      await taskStatusService.updateStatus(selectedWorkspace, editingColumn, {
        name: editingName,
      });
      setColumns((prev) =>
        prev.map((col) =>
          col.id === editingColumn ? { ...col, name: editingName } : col
        )
      );
    } catch (error) {
      logger.error("Error updating column name:", error);
    } finally {
      setEditingColumn(null);
      setEditingName("");
    }
  };

  const handleChangeColumnColor = async (columnId: number, color: string) => {
    if (selectedWorkspace === null) return;

    try {
      await taskStatusService.updateStatus(selectedWorkspace, columnId, {
        color,
      });
      setColumns((prev) =>
        prev.map((col) => (col.id === columnId ? { ...col, color } : col))
      );
    } catch (error) {
      logger.error("Error updating column color:", error);
    } finally {
      setShowColorPicker(null);
    }
  };

  const handleDeleteColumn = (columnId: number) => {
    if (
      selectedWorkspace === null ||
      columns.find((c) => c.id === columnId)?.tasks.length
    ) {
      alert(t("kanban.cannotDeleteStatus"));
      return;
    }

    setDeleteConfirmation({ isOpen: true, columnId });
  };

  const confirmDeleteColumn = async () => {
    if (!deleteConfirmation.columnId || selectedWorkspace === null) {
      setDeleteConfirmation({ isOpen: false, columnId: null });
      return;
    }

    try {
      await taskStatusService.deleteStatus(
        selectedWorkspace,
        deleteConfirmation.columnId
      );
      setColumns((prev) =>
        prev.filter((col) => col.id !== deleteConfirmation.columnId)
      );
    } catch (error) {
      logger.error("Error deleting column:", error);
    } finally {
      setDeleteConfirmation({ isOpen: false, columnId: null });
    }
  };

  const handleAddNewStatus = async () => {
    if (!newStatusName.trim() || selectedWorkspace === null) return;

    try {
      const newStatus = await taskStatusService.createStatus(
        selectedWorkspace,
        {
          name: newStatusName,
          color: newStatusColor,
        }
      );

      const newColumn: Column = {
        ...newStatus,
        tasks: [],
        isEditing: false,
        isHovered: false,
      };

      if (isAddingStatus?.after) {
        const index = columns.findIndex((c) => c.id === isAddingStatus.after);
        const newColumns = [...columns];
        newColumns.splice(index + 1, 0, newColumn);
        setColumns(newColumns);

        // Update order
        const reorderedStatuses = newColumns.map((col, idx) => ({
          id: col.id,
          order: idx,
        }));
        await taskStatusService.reorderStatuses(
          selectedWorkspace,
          reorderedStatuses
        );
      } else {
        setColumns([...columns, newColumn]);
      }
    } catch (error) {
      logger.error("Error creating new status:", error);
    } finally {
      setIsAddingStatus(null);
      setNewStatusName("");
      setNewStatusColor("#3B82F6");
    }
  };

  const handleCreateTask = async (taskData: ICreateTaskRequest) => {
    try {
      await taskService.createTask(taskData);
      loadAllTasks(taskData.workspaceId);
    } catch (error) {
      logger.error("Error creating task:", error);
    }
  };

  const handleOpenNewTaskModal = (columnStatusId: number) => {
    const currentWorkspaceId = selectedWorkspace || undefined;
    setModalWorkspaceId(currentWorkspaceId);
    setModalColumnStatus(columnStatusId);
    setIsNewTaskModalOpen(true);
  };

  const handleCloseNewTaskModal = () => {
    setIsNewTaskModalOpen(false);
    setModalWorkspaceId(undefined);
    setModalColumnStatus(undefined);
  };

  const handleDragStart = (task: ITask) => {
    setDraggedTask(task);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = async (e: React.DragEvent, targetColumnId: number) => {
    e.preventDefault();

    if (!draggedTask || draggedTask.status.id === targetColumnId) {
      setDraggedTask(null);
      return;
    }

    const previousColumns = columns;

    setColumns((prevColumns) => {
      const newColumns = prevColumns.map((column) => ({
        ...column,
        tasks: column.tasks.filter((task) => task.id !== draggedTask.id),
      }));

      const targetColumn = newColumns.find((col) => col.id === targetColumnId);

      if (targetColumn) {
        const updatedTask = {
          ...draggedTask,
          statusId: targetColumnId,
        };
        targetColumn.tasks.push(updatedTask);
      }
      return newColumns;
    });

    setDraggedTask(null);

    try {
      await taskService.updateTask(draggedTask.id, {
        statusId: targetColumnId,
      });
    } catch (error) {
      logger.error("Error updating task status:", error);
      setColumns(previousColumns);
    }
  };

  const navigateMonth = (direction: number) => {
    setCurrentDate((prevDate) => {
      const newDate = new Date(
        prevDate.getFullYear(),
        prevDate.getMonth() + direction,
        1
      );
      return newDate;
    });
  };

  const getColumnHeaderStyle = (color: string) => {
    return {
      backgroundColor: `${color}15`,
      borderColor: color,
      color: color,
    };
  };

  const getPriorityColor = (priority: ITask["priority"]) => {
    switch (priority) {
      case "HIGH":
        return "border-l-red-500 bg-red-50 dark:bg-red-900/10";
      case "MEDIUM":
        return "border-l-yellow-500 bg-yellow-50 dark:bg-yellow-900/10";
      case "LOW":
        return "border-l-green-500 bg-green-50 dark:bg-green-900/10";
      default:
        return "border-l-gray-500 bg-gray-50 dark:bg-gray-900/10";
    }
  };

  const getPriorityBadgeColor = (priority: ITask["priority"]) => {
    switch (priority) {
      case "HIGH":
        return "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400";
      case "MEDIUM":
        return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400";
      case "LOW":
        return "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400";
      default:
        return "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400";
    }
  };

  const filteredColumns = columns.map((column) => ({
    ...column,
    tasks: column.tasks.filter((task) =>
      task.title?.toLowerCase().includes(searchTerm.toLowerCase())
    ),
  }));

  return (
    <div className="min-h-screen p-6 md:p-8 lg:p-12">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="mb-8"
        >
          <div className="flex items-center gap-3 mb-2">
            <Squares2X2Icon className="w-8 h-8 text-blue-600" />
            <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
              {t("kanban.title")}
            </h1>
            <SparklesIcon className="w-6 h-6 text-yellow-500 animate-pulse" />
          </div>
          <p className="text-gray-600 dark:text-gray-400">
            {t("kanban.subtitle")}
          </p>
        </motion.div>

        {/* Filters Bar */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1 }}
          className="relative z-10 mb-8 flex flex-col md:flex-row justify-between items-center gap-4 p-4 bg-white/60 dark:bg-gray-800/60 backdrop-blur-sm rounded-xl border border-gray-200/50 dark:border-gray-700/50"
        >
          {/* Month Navigator */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => navigateMonth(-1)}
              className="p-2 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
            >
              <ChevronLeftIcon className="w-6 h-6" />
            </button>
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white w-48 text-center">
              {currentDate.toLocaleString(getLocale(), {
                month: "long",
                year: "numeric",
              })}
            </h2>
            <button
              onClick={() => navigateMonth(1)}
              className="p-2 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
            >
              <ChevronRightIcon className="w-6 h-6" />
            </button>
          </div>

          {/* Workspace Selector and Search */}
          <div className="flex flex-col sm:flex-row items-center gap-4 w-full md:w-auto">
            {/* Workspace Selector */}
            <div className="relative w-full sm:w-56">
              <button
                onClick={() =>
                  setIsWorkspaceDropdownOpen(!isWorkspaceDropdownOpen)
                }
                className="w-full px-4 py-3 bg-white/90 dark:bg-gray-700/90 border border-gray-200 dark:border-gray-600 rounded-xl flex items-center justify-between hover:border-blue-500 transition-colors"
              >
                <div className="flex items-center gap-2">
                  <BuildingOfficeIcon className="w-5 h-5 text-gray-500" />
                  <span className="font-medium text-gray-900 dark:text-gray-100 truncate">
                    {workspaces?.find((w) => Number(w.id) === selectedWorkspace)
                      ?.name || t("kanban.selectWorkspace")}
                  </span>
                </div>
                <ChevronDownIcon
                  className={`w-5 h-5 text-gray-500 transition-transform duration-300 ${
                    isWorkspaceDropdownOpen ? "rotate-180" : ""
                  }`}
                />
              </button>
              <AnimatePresence>
                {isWorkspaceDropdownOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="absolute top-full mt-2 w-full bg-white dark:bg-gray-800 rounded-xl shadow-lg border border-gray-200 dark:border-gray-700 py-2 z-50 max-h-64 overflow-y-auto"
                  >
                    {workspaces?.map((workspace) => (
                      <button
                        key={workspace.id}
                        onClick={() => {
                          setSelectedWorkspace(Number(workspace.id));
                          setIsWorkspaceDropdownOpen(false);
                        }}
                        className="w-full px-4 py-2 text-left hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                      >
                        {workspace.name}
                      </button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Search */}
            <div className="relative w-full sm:w-64">
              <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                placeholder={t("kanban.searchPlaceholder")}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-3 bg-white/90 dark:bg-gray-700/90 border border-gray-200 dark:border-gray-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
              />
            </div>
          </div>
        </motion.div>

        {/* Loading State */}
        {loading ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex justify-center items-center py-20"
          >
            <div className="flex flex-col items-center gap-4">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
              <p className="text-gray-600 dark:text-gray-400">
                {t("kanban.loadingTasks")}
              </p>
            </div>
          </motion.div>
        ) : (
          /* Kanban Board */
          <div className="relative">
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-6 pb-6">
              <AnimatePresence>
                {filteredColumns.map((column, columnIndex) => (
                  <React.Fragment key={column.id}>
                    <motion.div
                      layout
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.9 }}
                      transition={{ duration: 0.3, delay: columnIndex * 0.05 }}
                      className="w-full"
                      onMouseEnter={() => setHoveredColumn(column.id)}
                      onMouseLeave={() => setHoveredColumn(null)}
                    >
                      <motion.div
                        layout
                        initial={{ opacity: 0, x: 50 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -50 }}
                        transition={{ duration: 0.3, delay: columnIndex * 0.1 }}
                        className="h-full"
                      >
                        {/* Column Header */}
                        <div
                          className="rounded-t-xl p-4 border-2 relative group"
                          style={getColumnHeaderStyle(column.color)}
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2 flex-1">
                              {editingColumn === column.id ? (
                                <input
                                  ref={editInputRef}
                                  type="text"
                                  value={editingName}
                                  onChange={(e) =>
                                    setEditingName(e.target.value)
                                  }
                                  onBlur={handleSaveColumnName}
                                  onKeyPress={(e) => {
                                    if (e.key === "Enter")
                                      handleSaveColumnName();
                                  }}
                                  className="font-semibold text-lg bg-transparent outline-none border-b-2 flex-1"
                                  style={{ borderColor: column.color }}
                                />
                              ) : (
                                <h3
                                  className="font-semibold text-lg cursor-pointer flex-1"
                                  onClick={() =>
                                    selectedWorkspace !== null &&
                                    handleEditColumn(column.id)
                                  }
                                >
                                  {column.name}
                                </h3>
                              )}
                            </div>
                            <div className="flex items-center gap-2">
                              <span
                                className="text-sm font-bold px-2 py-1 rounded-full"
                                style={{
                                  backgroundColor: `${column.color}30`,
                                  color: column.color,
                                }}
                              >
                                {column.tasks.length}
                              </span>

                              {/* Actions for column */}
                              {selectedWorkspace !== null &&
                                hoveredColumn === column.id && (
                                  <motion.div
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    className="flex items-center gap-1"
                                  >
                                    <div className="relative">
                                      <button
                                        onClick={() =>
                                          setShowColorPicker(
                                            showColorPicker === column.id
                                              ? null
                                              : column.id
                                          )
                                        }
                                        className="p-1 hover:bg-white/20 rounded"
                                        style={{ color: column.color }}
                                      >
                                        <div
                                          className="w-4 h-4 rounded-full border-2"
                                          style={{
                                            borderColor: column.color,
                                            backgroundColor: column.color,
                                          }}
                                        />
                                      </button>
                                      {showColorPicker === column.id && (
                                        <div className="absolute top-full mt-2 right-0 bg-white dark:bg-gray-800 rounded-lg shadow-lg p-2 z-50 grid grid-cols-4 gap-2">
                                          {COLORS.map((color) => (
                                            <button
                                              key={color.value}
                                              onClick={() =>
                                                handleChangeColumnColor(
                                                  column.id,
                                                  color.value
                                                )
                                              }
                                              className="w-8 h-8 rounded-full hover:scale-110 transition-transform"
                                              style={{
                                                backgroundColor: color.value,
                                              }}
                                              title={color.name}
                                            />
                                          ))}
                                        </div>
                                      )}
                                    </div>
                                    {column.tasks.length === 0 && (
                                      <button
                                        onClick={() =>
                                          handleDeleteColumn(column.id)
                                        }
                                        className="p-1 hover:bg-red-500/20 rounded text-red-500"
                                      >
                                        <TrashIcon className="w-4 h-4" />
                                      </button>
                                    )}
                                  </motion.div>
                                )}
                              <button
                                onClick={() =>
                                  handleOpenNewTaskModal(column.id)
                                }
                                className="opacity-75 hover:opacity-100 transition-opacity"
                                style={{ color: column.color }}
                              >
                                <PlusIcon className="w-5 h-5" />
                              </button>
                            </div>
                          </div>
                        </div>

                        {/* Tasks Container */}
                        <div
                          className="space-y-3 min-h-[200px] p-4 rounded-b-xl border-x-2 border-b-2"
                          style={{
                            backgroundColor: `${column.color}05`,
                            borderColor: `${column.color}20`,
                          }}
                          onDragOver={handleDragOver}
                          onDrop={(e: React.DragEvent<Element>) =>
                            handleDrop(e, column.id)
                          }
                        >
                          <AnimatePresence>
                            {column.tasks.map((task, taskIndex) => (
                              <motion.div
                                key={task.id}
                                layout
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, scale: 0.9 }}
                                transition={{
                                  duration: 0.3,
                                  delay: taskIndex * 0.05,
                                }}
                                draggable
                                onDragStart={() => handleDragStart(task)}
                                className={`p-4 rounded-lg border-l-4 cursor-move hover:shadow-lg transition-all duration-200 bg-white/90 dark:bg-gray-800/90 backdrop-blur-sm ${getPriorityColor(
                                  task.priority
                                )} ${
                                  draggedTask?.id === task.id
                                    ? "opacity-50"
                                    : ""
                                }`}
                              >
                                <h4 className="font-medium text-gray-900 dark:text-white text-sm line-clamp-2 mb-3">
                                  {task.title || t("kanban.untitled")}
                                </h4>
                                {task.description && (
                                  <p className="text-xs text-gray-600 dark:text-gray-400 mb-3 line-clamp-2">
                                    {task.description}
                                  </p>
                                )}
                                <div className="flex items-center justify-between">
                                  {task.priority && (
                                    <span
                                      className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${getPriorityBadgeColor(
                                        task.priority
                                      )}`}
                                    >
                                      {t(
                                        getPriorityTranslationKey(task.priority)
                                      )}
                                    </span>
                                  )}
                                  {task.dueDate && (
                                    <span className="text-xs text-gray-500 dark:text-gray-400">
                                      {formatDate(task.dueDate)}
                                    </span>
                                  )}
                                </div>
                              </motion.div>
                            ))}
                          </AnimatePresence>

                          <button
                            onClick={() => handleOpenNewTaskModal(column.id)}
                            className="w-full p-3 border-2 border-dashed rounded-lg text-gray-500 dark:text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-all flex items-center justify-center gap-2 hover:scale-[1.02]"
                            style={{
                              borderColor: `${column.color}30`,
                              color: `${column.color}80`,
                            }}
                          >
                            <PlusIcon className="w-5 h-5" />
                            {t("kanban.addTask")}
                          </button>
                        </div>
                      </motion.div>
                    </motion.div>
                  </React.Fragment>
                ))}
              </AnimatePresence>
            </div>

            {/* Add New Status Button - Now as a card in the grid */}
            {selectedWorkspace !== null && (
              <div className="mt-6">
                {isAddingStatus ? (
                  <motion.div
                    initial={{ scale: 0.9 }}
                    animate={{ scale: 1 }}
                    className="max-w-md p-4 bg-white dark:bg-gray-800 rounded-xl border-2 border-dashed border-gray-300 dark:border-gray-600"
                  >
                    <input
                      ref={newStatusInputRef}
                      type="text"
                      placeholder={t("kanban.statusNamePlaceholder")}
                      value={newStatusName}
                      onChange={(e) => setNewStatusName(e.target.value)}
                      className="w-full px-3 py-2 border rounded-lg mb-3 dark:bg-gray-700 dark:border-gray-600"
                    />
                    <div className="flex items-center gap-2 mb-3">
                      <span className="text-sm text-gray-600 dark:text-gray-400">
                        {t("kanban.colorLabel")}
                      </span>
                      <div className="flex gap-2">
                        {COLORS.slice(0, 4).map((color) => (
                          <button
                            key={color.value}
                            onClick={() => setNewStatusColor(color.value)}
                            className={`w-6 h-6 rounded-full ${
                              newStatusColor === color.value
                                ? "ring-2 ring-offset-2"
                                : ""
                            }`}
                            style={{ backgroundColor: color.value }}
                          />
                        ))}
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={handleAddNewStatus}
                        className="flex-1 px-3 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
                      >
                        <CheckIcon className="w-5 h-5 mx-auto" />
                      </button>
                      <button
                        onClick={() => {
                          setIsAddingStatus(null);
                          setNewStatusName("");
                          setNewStatusColor("#3B82F6");
                        }}
                        className="flex-1 px-3 py-2 bg-gray-300 dark:bg-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-400 dark:hover:bg-gray-500 transition-colors"
                      >
                        <XMarkIcon className="w-5 h-5 mx-auto" />
                      </button>
                    </div>
                  </motion.div>
                ) : (
                  <button
                    onClick={() =>
                      setIsAddingStatus({
                        after:
                          filteredColumns[filteredColumns.length - 1]?.id || 0,
                      })
                    }
                    className="w-full max-w-md px-4 py-3 bg-gray-100 dark:bg-gray-800 rounded-xl border-2 border-dashed border-gray-300 dark:border-gray-600 hover:border-blue-500 dark:hover:border-blue-400 hover:bg-gray-200 dark:hover:bg-gray-700 transition-all flex items-center justify-center gap-2 group"
                  >
                    <PlusIcon className="w-5 h-5 text-gray-400 group-hover:text-blue-500 dark:group-hover:text-blue-400 transition-colors" />
                    <span className="text-gray-600 dark:text-gray-400 group-hover:text-blue-500 dark:group-hover:text-blue-400 font-medium">
                      {t("kanban.addNewStatus")}
                    </span>
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        <NewTaskModal
          isOpen={isNewTaskModalOpen}
          onClose={handleCloseNewTaskModal}
          onSubmit={handleCreateTask}
          initialStatusId={modalColumnStatus}
          initialWorkspaceId={modalWorkspaceId}
        />

        {/* Delete Status Confirmation Modal */}
        <ConfirmationModal
          isOpen={deleteConfirmation.isOpen}
          onClose={() =>
            setDeleteConfirmation({ isOpen: false, columnId: null })
          }
          onConfirm={confirmDeleteColumn}
          title={t("kanban.deleteStatusTitle")}
          message={t("kanban.confirmDeleteStatus")}
          confirmText={t("common.delete")}
          cancelText={t("common.cancel")}
          variant="danger"
        />
      </div>
    </div>
  );
};

export default KanbanView;
