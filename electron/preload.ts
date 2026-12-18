import { contextBridge, ipcRenderer, IpcRendererEvent } from 'electron'

// Use a strong Map so inline arrow callbacks aren't GC'd before off() is called
const listenerMap = new Map<
  (...args: unknown[]) => void,
  (_e: IpcRendererEvent, ...args: unknown[]) => void
>()

contextBridge.exposeInMainWorld('beehive', {
  sessions: {
    create:  (opts: object)                           => ipcRenderer.invoke('session:create', opts),
    kill:    (id: string)                             => ipcRenderer.invoke('session:kill', id),
    list:    ()                                       => ipcRenderer.invoke('sessions:list'),
    resize:  (id: string, cols: number, rows: number) => ipcRenderer.invoke('session:resize', id, cols, rows),
    write:   (id: string, data: string)               => ipcRenderer.send('session:write', id, data)
  },
  window: {
    new: () => ipcRenderer.invoke('window:new')
  },
  counsel: {
    ask: (parentId: string, question: string) => ipcRenderer.invoke('counsel:ask', parentId, question)
  },
  dialog: {
    openDir: () => ipcRenderer.invoke('dialog:openDir')
  },
  shell: {
    openExternal: (url: string) => ipcRenderer.invoke('shell:openExternal', url)
  },
  on(channel: string, cb: (...args: unknown[]) => void) {
    const wrapper = (_e: IpcRendererEvent, ...args: unknown[]) => cb(...args)
    listenerMap.set(cb, wrapper)
    ipcRenderer.on(channel, wrapper)
  },
  off(channel: string, cb: (...args: unknown[]) => void) {
    const wrapper = listenerMap.get(cb)
    if (wrapper) {
      ipcRenderer.off(channel, wrapper)
      listenerMap.delete(cb)
    }
  }
})
