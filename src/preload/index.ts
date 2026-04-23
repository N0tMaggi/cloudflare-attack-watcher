import { contextBridge, ipcRenderer } from "electron";
import type { IpcMainHandlers, IpcEventName, IpcEventPayloads } from "@shared/ipc-types";

const windowControls = {
  minimize: () => ipcRenderer.send("window:minimize"),
  maximize: () => ipcRenderer.send("window:maximize"),
  close: () => ipcRenderer.send("window:close"),
};

const api = {
  invoke<K extends keyof IpcMainHandlers>(
    channel: K,
    ...args: Parameters<IpcMainHandlers[K]>
  ): ReturnType<IpcMainHandlers[K]> {
    return ipcRenderer.invoke(channel, ...args) as ReturnType<IpcMainHandlers[K]>;
  },

  on<K extends IpcEventName>(
    channel: K,
    listener: (payload: IpcEventPayloads[K]) => void
  ): () => void {
    const wrapped = (_event: Electron.IpcRendererEvent, payload: IpcEventPayloads[K]) =>
      listener(payload);
    ipcRenderer.on(channel, wrapped);
    return () => ipcRenderer.removeListener(channel, wrapped);
  },
};

contextBridge.exposeInMainWorld("api", api);
contextBridge.exposeInMainWorld("windowControls", windowControls);
