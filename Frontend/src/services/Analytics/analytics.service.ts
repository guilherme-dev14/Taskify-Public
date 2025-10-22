/* eslint-disable @typescript-eslint/no-unused-vars */
import api from "../api";

export interface IAnalyticsFilters {
  workspaceId?: number;
  startDate?: string;
  endDate?: string;
  userId?: number;
}

export interface IProductivityMetrics {
  totalTasksCompleted: number;
  averageCompletionTime: number;
  tasksCompletedOnTime: number;
  tasksCompletedLate: number;
  productivityScore: number;
}

export interface IAnalyticsOverview {
  totalTasks: number;
  completedTasks: number;
  pendingTasks: number;
  overdueTasks: number;
  averageTaskDuration: number;
  mostProductiveDay: string;
}

export interface IDistributionData {
  byStatus: Record<string, number>;
  byPriority: Record<string, number>;
  byCategory: Record<string, number>;
  byUser: Array<{ userId: number; userName: string; taskCount: number }>;
}

export const analyticsService = {
  async getProductivityMetrics(
    filters: IAnalyticsFilters = {}
  ): Promise<IProductivityMetrics> {
    const params = new URLSearchParams();
    if (filters.workspaceId)
      params.append("workspaceId", filters.workspaceId.toString());
    if (filters.startDate) params.append("startDate", filters.startDate);
    if (filters.endDate) params.append("endDate", filters.endDate);
    if (filters.userId) params.append("userId", filters.userId.toString());

    const response = await api.get(
      `/analytics/productivity?${params.toString()}`
    );
    return response.data;
  },

  async getAnalyticsOverview(
    filters: IAnalyticsFilters = {}
  ): Promise<IAnalyticsOverview> {
    const params = new URLSearchParams();
    if (filters.workspaceId)
      params.append("workspaceId", filters.workspaceId.toString());
    if (filters.startDate) params.append("startDate", filters.startDate);
    if (filters.endDate) params.append("endDate", filters.endDate);

    const response = await api.get(
      `/analytics/overview?${params.toString()}`
    );
    return response.data;
  },

  async getDistributionData(
    filters: IAnalyticsFilters = {}
  ): Promise<IDistributionData> {
    const params = new URLSearchParams();
    if (filters.workspaceId)
      params.append("workspaceId", filters.workspaceId.toString());
    if (filters.startDate) params.append("startDate", filters.startDate);
    if (filters.endDate) params.append("endDate", filters.endDate);

    const response = await api.get(
      `/analytics/distribution?${params.toString()}`
    );
    return response.data;
  },
};
