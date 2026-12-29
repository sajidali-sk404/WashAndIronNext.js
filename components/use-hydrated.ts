"use client";
import { useSyncExternalStore } from "react";

const nothing = () => () => {};

/** False until the page's code is running. Text typed before that would be lost, so forms wait for it. */
export const useHydrated = () => useSyncExternalStore(nothing, () => true, () => false);
