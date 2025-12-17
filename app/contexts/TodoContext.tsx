import React, { createContext, useState, useContext, useEffect } from 'react';
import {
  initDB,
  getTodos,
  addTodo,
  updateTodo,
  deleteTodo,
  toggleTodoStatus,
  getTodoStatistics,
  getTodosByStatus,
  Todo
} from '../services/todoService';

interface TodoContextType {
  todos: Todo[];
  filteredTodos: Todo[];
  selectedStatus: 'Done' | 'Undone' | 'all';
  statistics: { total: number; done: number; undone: number };
  loading: boolean;
  
  // Actions
  loadTodos: (status?: 'Done' | 'Undone' | 'all') => Promise<void>;
  handleAddTodo: (text: string) => Promise<void>;
  handleUpdateTodo: (id: number, text: string) => Promise<void>;
  handleToggleStatus: (id: number, currentStatus: 'Done' | 'Undone') => Promise<void>;
  handleDeleteTodo: (id: number) => Promise<void>;
  filterByStatus: (status: 'Done' | 'Undone' | 'all') => Promise<void>;
  markAsDone: (id: number) => Promise<void>;
  markAsUndone: (id: number) => Promise<void>;
}

const TodoContext = createContext<TodoContextType | undefined>(undefined);

export const TodoProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [todos, setTodos] = useState<Todo[]>([]);
  const [filteredTodos, setFilteredTodos] = useState<Todo[]>([]);
  const [selectedStatus, setSelectedStatus] = useState<'Done' | 'Undone' | 'all'>('all');
  const [statistics, setStatistics] = useState({ total: 0, done: 0, undone: 0 });
  const [loading, setLoading] = useState(true);

  // Initialize database and load todos
  useEffect(() => {
    const initializeApp = async () => {
      try {
        setLoading(true);
        await initDB();
        await loadTodos();
      } catch (error) {
        console.error('Failed to initialize app:', error);
      } finally {
        setLoading(false);
      }
    };

    initializeApp();
  }, []);

  // Load todos with optional status filter
  const loadTodos = async (status: 'Done' | 'Undone' | 'all' = 'all') => {
    try {
      setLoading(true);
      
      let todosData: Todo[];
      
      if (status === 'all') {
        todosData = await getTodos();
      } else {
        todosData = await getTodosByStatus(status);
      }
      
      setFilteredTodos(todosData);
      setSelectedStatus(status);
      
      // Get all todos for statistics
      const allTodos = await getTodos();
      setTodos(allTodos);
      
      // Update statistics
      const stats = await getTodoStatistics();
      setStatistics(stats);
      
    } catch (error) {
      console.error('Error loading todos:', error);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  // Add new todo
  const handleAddTodo = async (text: string) => {
    try {
      await addTodo(text);
      await loadTodos(selectedStatus);
    } catch (error) {
      console.error('Error adding todo:', error);
      throw error;
    }
  };

  // Update todo text
  const handleUpdateTodo = async (id: number, text: string) => {
    try {
      await updateTodo(id, { text });
      await loadTodos(selectedStatus);
    } catch (error) {
      console.error('Error updating todo:', error);
      throw error;
    }
  };

  // Toggle todo status (Done/Undone)
  const handleToggleStatus = async (id: number, currentStatus: 'Done' | 'Undone') => {
    try {
      await toggleTodoStatus(id, currentStatus);
      await loadTodos(selectedStatus);
    } catch (error) {
      console.error('Error toggling todo status:', error);
      throw error;
    }
  };

  // Mark todo as done
  const markAsDone = async (id: number) => {
    try {
      await updateTodo(id, { status: 'Done', done: 1 });
      await loadTodos(selectedStatus);
    } catch (error) {
      console.error('Error marking todo as done:', error);
      throw error;
    }
  };

  // Mark todo as undone
  const markAsUndone = async (id: number) => {
    try {
      await updateTodo(id, { status: 'Undone', done: 0 });
      await loadTodos(selectedStatus);
    } catch (error) {
      console.error('Error marking todo as undone:', error);
      throw error;
    }
  };

  // Delete todo
  const handleDeleteTodo = async (id: number) => {
    try {
      await deleteTodo(id);
      await loadTodos(selectedStatus);
    } catch (error) {
      console.error('Error deleting todo:', error);
      throw error;
    }
  };

  // Filter todos by status
  const filterByStatus = async (status: 'Done' | 'Undone' | 'all') => {
    await loadTodos(status);
  };

  const value: TodoContextType = {
    todos,
    filteredTodos,
    selectedStatus,
    statistics,
    loading,
    loadTodos,
    handleAddTodo,
    handleUpdateTodo,
    handleToggleStatus,
    handleDeleteTodo,
    filterByStatus,
    markAsDone,
    markAsUndone
  };

  return (
    <TodoContext.Provider value={value}>
      {children}
    </TodoContext.Provider>
  );
};

// Custom hook to use the todo context
export const useTodo = (): TodoContextType => {
  const context = useContext(TodoContext);
  if (!context) {
    throw new Error('useTodo must be used within a TodoProvider');
  }
  return context;
};