export interface ITask {
  id: number;
  title: string;
  description: string;
  notes?: string;
  status: ITaskStatus;
  priority: "LOW" | "MEDIUM" | "HIGH" | "URGENT";
  dueDate: string;
  estimatedHours?: number;
  actualHours?: number;
  createdAt: string;
  updatedAt: string;
  workspace: { id: number; name: string };
  categories: string[];
  progress: number;
  assignedTo?: {
    id: number;
    username: string;
    firstName: string;
    lastName: string;
    email: string;
  };
  creator?: {
    id: number;
    firstName: string;
    lastName: string;
    email: string;
  };
  attachments?: {
    id: number;
    filename?: string;
    originalName: string;
    size: number;
    contentType?: string;
    mimeType?: string;
    uploadedAt: string;
  }[];
  checklist?: {
    id: number;
    text: string;
    completed: boolean;
    orderIndex: number;
    assignee?: {
      id: number;
      firstName: string;
      lastName: string;
      email: string;
    };
    dueDate?: string;
  }[];
}
export interface ITaskStatus {
  id: number;
  name: string;
  color: string;
  order: number;
}
export interface ICreateTaskRequest {
  title: string;
  description: string;
  priority: "LOW" | "MEDIUM" | "HIGH" | "URGENT";
  dueDate: string | null;
  estimatedHours?: number;
  actualHours?: number;
  workspaceId: number;
  assigneeId?: number;
  categoryIds: number[];
  statusId?: number;
  attachments?: File[];
}

export interface IUpdateTaskRequest {
  title?: string;
  description?: string;
  notes?: string;
  statusId?: number;
  priority?: "LOW" | "MEDIUM" | "HIGH" | "URGENT";
  dueDate?: string | null;
  estimatedHours?: number | null;
  actualHours?: number | null;
  workspaceId?: number | null;
  assignedToId?: number | null;
  categoryIds?: number[];
}
export interface ITaskFilters {
  page: number;
  size: number;
  workspaceId?: number;
  statusId?: number;
  priority?: "LOW" | "MEDIUM" | "HIGH" | "URGENT";
  sortBy: "createdAt" | "updatedAt";
  sortDir: "asc" | "desc";
}

export interface ITasksResponse {
  content: ITask[];
  totalElements: number;
  page: number;
  totalPages: number;
  size: number;
  first: boolean;
  last: boolean;
  empty: boolean;
}

export interface ITaskDependency {
  id: number;
  taskId: number;
  dependsOnTaskId: number;
  type:
    | "FINISH_TO_START"
    | "START_TO_START"
    | "FINISH_TO_FINISH"
    | "START_TO_FINISH";
  dependentTask: {
    id: number;
    title: string;
    status: string;
  };
}

export interface ITimeTracking {
  id: number;
  task: {
    id: number;
    title: string;
    status: "NEW" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED";
    priority: "LOW" | "MEDIUM" | "HIGH" | "URGENT";
  };
  user: {
    id: number;
    username: string;
    firstName?: string;
    lastName?: string;
    email: string;
  };
  startTime: string;
  endTime?: string;
  duration?: number;
  description?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  formattedDuration: string;
  currentDuration: number;
}

export interface ITimeTrackingSummary {
  totalMinutes: number;
  formattedTotalTime: string;
  sessionsCount: number;
  activeSessionsCount: number;
}

export interface ITimeTrackingRequest {
  taskId: number;
  description?: string;
}

export interface IBulkTaskOperationRequest {
  taskIds: number[];
  status?: "NEW" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED";
  priority?: "LOW" | "MEDIUM" | "HIGH" | "URGENT";
  assignedToId?: number;
  categoryIds?: number[];
}

export interface IUpdateChecklistRequest {
  items: Array<{
    id?: number;
    text: string;
    completed: boolean;
    order: number;
    assigneeId?: number;
    dueDate?: string;
  }>;
}
