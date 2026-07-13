import { useSelector, useDispatch } from "react-redux";
import type { RootState, AppDispatch } from "./store";

/**
 * Typed hooks for Redux — use these instead of plain useSelector/useDispatch.
 * This gives full type inference without manual generics at every call site.
 */
export const useAppDispatch = useDispatch.withTypes<AppDispatch>();
export const useAppSelector = useSelector.withTypes<RootState>();
