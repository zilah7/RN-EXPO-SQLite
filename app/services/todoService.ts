import * as SQLite from "expo-sqlite";

let db: SQLite.SQLiteDatabase | null = null;

async function getDB() {
  if (!db) {
    db = await SQLite.openDatabaseAsync("databaseName");
  }
  return db;
}

export type Todo = {
  id?: number;
  text: string;
  done: number;       
  status: 'Done' | 'Undone'; // Kolom baru: status
  finished_at?: string; // Kolom baru: tanggal selesai
  created_at?: string;
};

/** Create table dengan kolom baru */
export async function initDB(): Promise<void> {
  const db = await getDB();

  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS todos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      text TEXT NOT NULL,
      done INTEGER NOT NULL DEFAULT 0,
      status TEXT DEFAULT 'Undone', -- Kolom status baru
      finished_at DATETIME, -- Kolom tanggal selesai baru
      created_at DATETIME DEFAULT (datetime('now'))
    );
  `);
  
  // Migrasi: tambahkan kolom jika tabel sudah ada
  await migrateDatabase();
}

/** Migrasi database untuk menambahkan kolom baru */
export async function migrateDatabase(): Promise<void> {
  try {
    const db = await getDB();
    
    // Cek apakah kolom status sudah ada
    const tableInfo = await db.getAllAsync<{ name: string }>('PRAGMA table_info(todos)');
    const hasStatus = tableInfo.some(col => col.name === 'status');
    const hasFinishedAt = tableInfo.some(col => col.name === 'finished_at');

    if (!hasStatus) {
      await db.execAsync('ALTER TABLE todos ADD COLUMN status TEXT DEFAULT "Undone"');
      console.log('Added status column');
    }

    if (!hasFinishedAt) {
      await db.execAsync('ALTER TABLE todos ADD COLUMN finished_at DATETIME');
      console.log('Added finished_at column');
    }
  } catch (error) {
    console.error('Error during migration:', error);
  }
}

/** Get all todos dengan filter status opsional */
export async function getTodos(status?: 'Done' | 'Undone'): Promise<Todo[]> {
  const db = await getDB();
  
  let query = "SELECT * FROM todos";
  const params: any[] = [];

  if (status) {
    query += " WHERE status = ?";
    params.push(status);
  }

  query += " ORDER BY id DESC;";
  
  const rows = await db.getAllAsync<Todo>(query, params);
  return rows;
}

/** Insert todo dengan status default */
export async function addTodo(text: string): Promise<number> {
  const db = await getDB();

  const result = await db.runAsync(
    "INSERT INTO todos (text, done, status) VALUES (?, 0, 'Undone');",
    [text]
  );

  return result.lastInsertRowId ?? 0;
}

/** Update todo dengan support untuk status dan finished_at */
export async function updateTodo(
  id: number,
  fields: { text?: string; done?: number; status?: 'Done' | 'Undone' }
): Promise<void> {
  const db = await getDB();

  const sets: string[] = [];
  const params: any[] = [];

  if (fields.text !== undefined) {
    sets.push("text = ?");
    params.push(fields.text);
  }

  if (fields.done !== undefined) {
    sets.push("done = ?");
    params.push(fields.done);
  }

  if (fields.status !== undefined) {
    sets.push("status = ?");
    params.push(fields.status);
    
    // Jika status berubah menjadi 'Done', set finished_at
    if (fields.status === 'Done') {
      sets.push("finished_at = datetime('now')");
    } else if (fields.status === 'Undone') {
      sets.push("finished_at = NULL");
    }
  }

  if (sets.length === 0) return;

  params.push(id);

  await db.runAsync(
    `UPDATE todos SET ${sets.join(", ")} WHERE id = ?;`,
    params
  );
}

/** Update status todo saja */
export async function updateTodoStatus(
  id: number, 
  status: 'Done' | 'Undone'
): Promise<void> {
  await updateTodo(id, { status });
}

/** Toggle status todo */
export async function toggleTodoStatus(id: number, currentStatus: 'Done' | 'Undone'): Promise<void> {
  const newStatus = currentStatus === 'Done' ? 'Undone' : 'Done';
  await updateTodo(id, { status: newStatus });
}

/** Delete todo */
export async function deleteTodo(id: number): Promise<void> {
  const db = await getDB();
  await db.runAsync("DELETE FROM todos WHERE id = ?;", [id]);
}

/** Get todo statistics */
export async function getTodoStatistics(): Promise<{
  total: number;
  done: number;
  undone: number;
}> {
  const db = await getDB();
  
  const totalResult = await db.getFirstAsync<{ count: number }>(
    "SELECT COUNT(*) as count FROM todos"
  );
  
  const doneResult = await db.getFirstAsync<{ count: number }>(
    "SELECT COUNT(*) as count FROM todos WHERE status = 'Done'"
  );
  
  const undoneResult = await db.getFirstAsync<{ count: number }>(
    "SELECT COUNT(*) as count FROM todos WHERE status = 'Undone'"
  );
  
  return {
    total: totalResult?.count || 0,
    done: doneResult?.count || 0,
    undone: undoneResult?.count || 0
  };
}

/** Search todos by text */
export async function searchTodos(searchTerm: string): Promise<Todo[]> {
  const db = await getDB();
  
  const rows = await db.getAllAsync<Todo>(
    "SELECT * FROM todos WHERE text LIKE ? ORDER BY id DESC;",
    [`%${searchTerm}%`]
  );
  
  return rows;
}

/** Get todos by status (Done/Undone) */
export async function getTodosByStatus(status: 'Done' | 'Undone'): Promise<Todo[]> {
  return getTodos(status);
}

/** Mark todo as done */
export async function markAsDone(id: number): Promise<void> {
  await updateTodo(id, { 
    status: 'Done',
    done: 1 
  });
}

/** Mark todo as undone */
export async function markAsUndone(id: number): Promise<void> {
  await updateTodo(id, { 
    status: 'Undone',
    done: 0 
  });
}

export default {
  initDB,
  getTodos,
  addTodo,
  updateTodo,
  deleteTodo,
  updateTodoStatus,
  toggleTodoStatus,
  getTodoStatistics,
  searchTodos,
  getTodosByStatus,
  markAsDone,
  markAsUndone,
  migrateDatabase
};