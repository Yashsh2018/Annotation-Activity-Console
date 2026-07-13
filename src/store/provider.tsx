"use client";

import { Provider } from "react-redux";
import { store } from "./store";

/**
 * Client-side Redux Provider wrapper.
 * This is a client component because Redux state lives in the browser.
 * Next.js App Router renders server components by default, so we need
 * this explicit "use client" boundary.
 */
export function StoreProvider({ children }: { children: React.ReactNode }) {
  return <Provider store={store}>{children}</Provider>;
}
