/* eslint-disable @typescript-eslint/no-explicit-any */
import api from "../api";
import {
  type ITask,
  type ITimeTracking,
  type ITimeTrackingSummary,
  type ITimeTrackingRequest,
  type IBulkTaskOperationRequest,
} from "../../types/task.types";

export const advancedTaskService = {

  startTimeTracking: async (
    request: ITimeTrackingRequest
  ): Promise<ITimeTracking> => {
    const response = await api.post("/tasks/time-tracking/start", request);
    return response.data;
  },

  stopTimeTracking: async (timeTrackingId: number): Promise<ITimeTracking> => {
    const response = await api.patch(
      `/tasks/time-tracking/${timeTrackingId}/stop`
    );
    return response.data;
  },

  getTimeTrackingEntries: async (taskId: number): Promise<ITimeTracking[]> => {
    const response = await api.get(`/tasks/${taskId}/time-tracking`);
    return response.data;
  },

  updateTimeTracking: async (
    timeTrackingId: number,
    updates: Partial<Omit<ITimeTracking, "id" | "user" | "task">>
  ): Promise<ITimeTracking> => {
    const response = await api.patch(
      `/tasks/time-tracking/${timeTrackingId}`,
      updates
    );
    return response.data;
  },

  deleteTimeTracking: async (timeTrackingId: number): Promise<void> => {
    await api.delete(`/tasks/time-tracking/${timeTrackingId}`);
  },

  getTotalTimeSpent: async (taskId: number): Promise<ITimeTrackingSummary> => {
    const response = await api.get(`/tasks/${taskId}/total-time`);
    return response.data;
  },

  getActiveTimeTrackingSessions: async (): Promise<ITimeTracking[]> => {
    const response = await api.get("/tasks/time-tracking/active");
    return response.data;
  },

  getTimeTrackingHistory: async (
    startDate?: string,
    endDate?: string
  ): Promise<ITimeTracking[]> => {
    const params = new URLSearchParams();
    if (startDate) params.append("startDate", startDate);
    if (endDate) params.append("endDate", endDate);

    const response = await api.get(
      `/tasks/time-tracking/history?${params.toString()}`
    );
    return response.data;
  },

  bulkUpdateTasks: async (
    request: IBulkTaskOperationRequest
  ): Promise<ITask[]> => {
    const response = await api.put("/tasks/bulk-update", request);
    return response.data;
  },

  bulkDeleteTasks: async (taskIds: number[]): Promise<void> => {
    await api.delete("/tasks/bulk-delete", { data: taskIds });
  },
};
