import { contextBridge, ipcRenderer } from "electron";

contextBridge.exposeInMainWorld("terrainAPI", {
  generateTerrain: (config: any) => ipcRenderer.invoke("generate-terrain", config),
  exportTerrain: (options: any) => ipcRenderer.invoke("export-terrain", options),
  onProgress: (callback: (progress: number) => void) => {
    ipcRenderer.on("terrain-progress", (_, progress) => callback(progress));
  }
});
