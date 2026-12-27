import type { Board, Column } from '@/types';
import { createId } from '@/lib/ids';

const STORAGE_KEY = 'planpulse_boards_mock';

function getStoredBoards(): Board[] {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? (JSON.parse(data) as Board[]) : [];
  } catch {
    return [];
  }
}

function setStoredBoards(boards: Board[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(boards));
  } catch (error) {
    console.error('Failed to save boards to localStorage:', error);
  }
}

const DEFAULT_COLUMNS = [
  { title: 'Backlog', order: 1 },
  { title: 'To Do', order: 2 },
  { title: 'In Progress', order: 3 },
  { title: 'In Review', order: 4 },
  { title: 'Done', order: 5 },
];

export const boardMockService = {
  async getBoardByProjectId(projectId: string): Promise<Board> {
    await new Promise((resolve) => setTimeout(resolve, 300));
    const boards = getStoredBoards();
    let board = boards.find((b) => b.projectId === projectId);

    if (!board) {
      const boardId = `brd-${projectId}`;
      const columns: Column[] = DEFAULT_COLUMNS.map((col, idx) => ({
        id: `col-${projectId}-${idx + 1}`,
        boardId,
        title: col.title,
        order: col.order,
        taskIds: [],
      }));

      board = {
        id: boardId,
        projectId,
        name: 'Main Board',
        columns,
      };

      boards.push(board);
      setStoredBoards(boards);
    }

    return board;
  },

  async createColumn(projectId: string, title: string): Promise<Column> {
    await new Promise((resolve) => setTimeout(resolve, 300));
    const boards = getStoredBoards();
    const boardIndex = boards.findIndex((b) => b.projectId === projectId);

    if (boardIndex === -1) {
      throw new Error('Board not found for this project');
    }

    const board = boards[boardIndex];
    const newColumn: Column = {
      id: createId(`col-${projectId}`),
      boardId: board.id,
      title,
      order: board.columns.length + 1,
      taskIds: [],
    };

    board.columns.push(newColumn);
    boards[boardIndex] = board;
    setStoredBoards(boards);
    return newColumn;
  },

  async updateColumn(projectId: string, columnId: string, title: string): Promise<Column> {
    await new Promise((resolve) => setTimeout(resolve, 200));
    const boards = getStoredBoards();
    const boardIndex = boards.findIndex((b) => b.projectId === projectId);

    if (boardIndex === -1) {
      throw new Error('Board not found');
    }

    const board = boards[boardIndex];
    const colIndex = board.columns.findIndex((c) => c.id === columnId);

    if (colIndex === -1) {
      throw new Error('Column not found');
    }

    board.columns[colIndex].title = title;
    boards[boardIndex] = board;
    setStoredBoards(boards);
    return board.columns[colIndex];
  },

  async deleteColumn(projectId: string, columnId: string): Promise<void> {
    await new Promise((resolve) => setTimeout(resolve, 200));
    const boards = getStoredBoards();
    const boardIndex = boards.findIndex((b) => b.projectId === projectId);

    if (boardIndex === -1) return;

    const board = boards[boardIndex];
    board.columns = board.columns.filter((c) => c.id !== columnId);
    boards[boardIndex] = board;
    setStoredBoards(boards);
  },

  async reorderColumns(projectId: string, columns: Column[]): Promise<void> {
    const boards = getStoredBoards();
    const boardIndex = boards.findIndex((b) => b.projectId === projectId);
    if (boardIndex !== -1) {
      boards[boardIndex].columns = columns.map((c, idx) => ({ ...c, order: idx + 1 }));
      setStoredBoards(boards);
    }
  },
};
