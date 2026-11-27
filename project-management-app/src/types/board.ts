export interface Column {
  id: string;
  boardId: string;
  title: string;
  order: number;
  taskIds: string[];
}

export interface Board {
  id: string;
  projectId: string;
  name: string;
  columns: Column[];
}
