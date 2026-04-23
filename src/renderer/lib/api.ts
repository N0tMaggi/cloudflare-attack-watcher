import { useEffect } from "react";
import type { IpcMainHandlers, IpcEventName, IpcEventPayloads } from "@shared/ipc-types";

export function invoke<K extends keyof IpcMainHandlers>(
  channel: K,
  ...args: Parameters<IpcMainHandlers[K]>
): ReturnType<IpcMainHandlers[K]> {
  return window.api.invoke(channel, ...args);
}

export function useIpcEvent<K extends IpcEventName>(
  channel: K,
  handler: (payload: IpcEventPayloads[K]) => void,
  deps: React.DependencyList = []
): void {
  useEffect(() => {
    const unsub = window.api.on(channel, handler);
    return unsub;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}
