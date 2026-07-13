import localforage from "localforage";
import type { Task } from "@/types/task";

const taskStore = localforage.createInstance({
  name: "annotation-console",
  storeName: "tasks",
  description: "Cached task data for offline-first loading",
});

export interface CachedTaskData {
  tasks: Task[];
  meta: {
    page: number;
    pageSize: number;
    total: number;
  };
  cachedAt: number;
}

export async function cacheTasks(
  tasks: Task[],
  meta: { page: number; pageSize: number; total: number }
): Promise<void> {
  try {
    const entry: CachedTaskData = {
      tasks,
      meta,
      cachedAt: Date.now(),
    };
    await taskStore.setItem("latest-tasks", entry);
  } catch (err) {
    console.warn("Failed to write cache:", err);
  }
}

export async function getCachedTasks(): Promise<CachedTaskData | null> {
  try {
    const entry = await taskStore.getItem<CachedTaskData>("latest-tasks");
    if (
      entry &&
      Array.isArray(entry.tasks) &&
      typeof entry.cachedAt === "number"
    ) {
      return entry;
    }
    return null;
  } catch (err) {
    console.warn("Failed to read cache:", err);
    return null;
  }
}

export async function clearTaskCache(): Promise<void> {
  try {
    await taskStore.removeItem("latest-tasks");
  } catch (err) {
    console.warn("Failed to clear cache:", err);
  }
}
