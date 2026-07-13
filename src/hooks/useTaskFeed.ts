"use client";

import { useEffect, useRef, useCallback } from "react";
import { useStore } from "react-redux";
import { useAppDispatch } from "@/store/hooks";
import {
  taskUpdated,
  taskAssigned,
  annotationCreated,
  setWsConnected,
  fetchSingleTask,
} from "@/store/tasksSlice";
import type { RootState } from "@/store/store";
import type { WsEvent } from "@/types/api";

const WS_URL = "ws://localhost:4000/ws";
const MAX_RECONNECT_DELAY = 30000;
const INITIAL_RECONNECT_DELAY = 1000;

export function useTaskFeed(): void {
  const dispatch = useAppDispatch();
  const reduxStore = useStore<RootState>();
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectAttemptRef = useRef(0);
  const reconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const fetchedUnknownIdsRef = useRef(new Set<string>());
  const mountedRef = useRef(true);

  const handleMessage = useCallback(
    (event: MessageEvent) => {
      try {
        const data: WsEvent = JSON.parse(event.data);

        switch (data.kind) {
          case "task.updated": {
            const { id, status, updatedAt } = data.payload;
            dispatch(taskUpdated({ id, status, updatedAt }));

            const state = reduxStore.getState();
            if (!state.tasks.entities[id] && !fetchedUnknownIdsRef.current.has(id)) {
              fetchedUnknownIdsRef.current.add(id);
              dispatch(fetchSingleTask(id));
            }
            break;
          }

          case "task.assigned": {
            const { id, assignee } = data.payload;
            dispatch(taskAssigned({ id, assignee }));

            const state = reduxStore.getState();
            if (!state.tasks.entities[id] && !fetchedUnknownIdsRef.current.has(id)) {
              fetchedUnknownIdsRef.current.add(id);
              dispatch(fetchSingleTask(id));
            }
            break;
          }

          case "annotation.created": {
            const { taskId } = data.payload;
            dispatch(annotationCreated({ taskId }));

            const state = reduxStore.getState();
            if (!state.tasks.entities[taskId] && !fetchedUnknownIdsRef.current.has(taskId)) {
              fetchedUnknownIdsRef.current.add(taskId);
              dispatch(fetchSingleTask(taskId));
            }
            break;
          }
        }
      } catch (err) {
        console.warn("[useTaskFeed] Failed to parse WS message:", err);
      }
    },
    [dispatch, reduxStore]
  );

  const connect = useCallback(function connectFn() {
    if (!mountedRef.current) return;

    if (wsRef.current) {
      wsRef.current.close();
    }

    const ws = new WebSocket(WS_URL);
    wsRef.current = ws;

    ws.onopen = () => {
      if (!mountedRef.current) return;
      reconnectAttemptRef.current = 0;
      dispatch(setWsConnected(true));
    };

    ws.onmessage = handleMessage;

    ws.onclose = () => {
      if (!mountedRef.current) return;
      dispatch(setWsConnected(false));

      const delay = Math.min(
        INITIAL_RECONNECT_DELAY * Math.pow(2, reconnectAttemptRef.current),
        MAX_RECONNECT_DELAY
      );
      reconnectAttemptRef.current += 1;

      reconnectTimerRef.current = setTimeout(() => {
        if (mountedRef.current) {
          connectFn();
        }
      }, delay);
    };

    ws.onerror = () => {};
  }, [dispatch, handleMessage]);

  useEffect(() => {
    mountedRef.current = true;
    connect();

    return () => {
      mountedRef.current = false;
      if (reconnectTimerRef.current) {
        clearTimeout(reconnectTimerRef.current);
      }
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, [connect]);
}
