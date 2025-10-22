export interface ICategoryResponse {
  id: number;
  name: string;
  description: string;
  workspaceId: number;
}

export interface ICreateCategory {
  name: string;
  description: string;
  workspaceId: number;
}

export interface IUpdateCategory {
  id: number;
  name?: string;
  description?: string;
}
