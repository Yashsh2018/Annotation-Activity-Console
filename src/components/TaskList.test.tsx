import React from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Provider } from "react-redux";
import { configureStore } from "@reduxjs/toolkit";
import tasksReducer from "@/store/tasksSlice";
import { TaskList } from "./TaskList";
import { Filters } from "./Filters";
import { TaskType, TaskStatus } from "@/types/task";
import type { Task } from "@/types/task";
import "@testing-library/jest-dom";

// Helper to create a store with pre-loaded tasks
function makeStore(tasks: Task[], overrides: Record<string, unknown> = {}) {
  const entities: Record<string, Task> = {};
  const ids: string[] = [];
  for (const t of tasks) {
    entities[t.id] = t;
    ids.push(t.id);
  }

  return configureStore({
    reducer: { tasks: tasksReducer },
    preloadedState: {
      tasks: {
        ids,
        entities,
        currentPage: 1,
        pageSize: 20,
        total: tasks.length,
        status: "succeeded" as const,
        error: null,
        filterType: "all" as const,
        filterStatus: "all" as const,
        searchQuery: "",
        sortField: "updatedAt" as const,
        sortDirection: "desc" as const,
        dataSource: "fresh" as const,
        cachedAt: null,
        wsConnected: false,
        selectedTaskId: null,
        ...overrides,
      },
    },
  });
}

function makeTask(overrides: Partial<Task> = {}): Task {
  return {
    id: "t1",
    title: "Test Task",
    type: TaskType.Image,
    status: TaskStatus.InProgress,
    assignee: { id: "u1", name: "Asha" },
    annotationCount: 5,
    updatedAt: 1719600037000,
    meta: {},
    originalType: "image",
    ...overrides,
  } as Task;
}

// Wrapper component with both Filters and TaskList
function TestApp({ tasks, overrides }: { tasks: Task[]; overrides?: Record<string, unknown> }) {
  const store = makeStore(tasks, overrides);
  return (
    <Provider store={store}>
      <Filters />
      <TaskList />
    </Provider>
  );
}

describe("TaskList + Filters interaction", () => {
  const testTasks: Task[] = [
    makeTask({
      id: "t1",
      title: "Image Analysis",
      type: TaskType.Image,
      status: TaskStatus.InProgress,
      updatedAt: 3000,
    }),
    makeTask({
      id: "t2",
      title: "Audio Transcription",
      type: TaskType.Audio,
      status: TaskStatus.Done,
      updatedAt: 2000,
    }),
    makeTask({
      id: "t3",
      title: "Text Review",
      type: TaskType.Text,
      status: TaskStatus.InProgress,
      updatedAt: 1000,
    }),
  ];

  it("renders all tasks when no filter is active", () => {
    render(<TestApp tasks={testTasks} />);
    expect(screen.getByText("Image Analysis")).toBeInTheDocument();
    expect(screen.getByText("Audio Transcription")).toBeInTheDocument();
    expect(screen.getByText("Text Review")).toBeInTheDocument();
  });

  it("filters tasks by type when dropdown changes", async () => {
    const user = userEvent.setup();
    render(<TestApp tasks={testTasks} />);

    const typeSelect = screen.getByDisplayValue("All Types");
    await user.selectOptions(typeSelect, "image");

    expect(screen.getByText("Image Analysis")).toBeInTheDocument();
    expect(screen.queryByText("Audio Transcription")).not.toBeInTheDocument();
    expect(screen.queryByText("Text Review")).not.toBeInTheDocument();
  });

  it("filters tasks by status when dropdown changes", async () => {
    const user = userEvent.setup();
    render(<TestApp tasks={testTasks} />);

    const statusSelect = screen.getByDisplayValue("All Statuses");
    await user.selectOptions(statusSelect, "done");

    expect(screen.queryByText("Image Analysis")).not.toBeInTheDocument();
    expect(screen.getByText("Audio Transcription")).toBeInTheDocument();
    expect(screen.queryByText("Text Review")).not.toBeInTheDocument();
  });

  it("shows empty state when no tasks match filter", async () => {
    const user = userEvent.setup();
    render(<TestApp tasks={testTasks} />);

    const typeSelect = screen.getByDisplayValue("All Types");
    await user.selectOptions(typeSelect, "unknown");

    expect(screen.getByText("No tasks match your filters.")).toBeInTheDocument();
  });

  it("renders loading skeleton when status is loading and no tasks", () => {
    const store = makeStore([], { status: "loading" });
    render(
      <Provider store={store}>
        <TaskList />
      </Provider>
    );
    // Should show skeleton placeholders (animated divs)
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });

  it("renders error state when failed and no tasks", () => {
    const store = makeStore([], { status: "failed", error: "Network error" });
    render(
      <Provider store={store}>
        <TaskList />
      </Provider>
    );
    expect(screen.getByText(/Network error/)).toBeInTheDocument();
  });
});
