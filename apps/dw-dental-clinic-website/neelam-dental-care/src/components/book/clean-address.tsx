"use client";
import { useEffect } from "react";

/** Removes "?new=1", so a refreshed or shared link is the plain one. */
export function CleanAddress() {
  useEffect(() => window.history.replaceState(window.history.state, "", window.location.pathname), []);
  return null;
}
