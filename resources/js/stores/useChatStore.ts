import { create } from 'zustand';

interface ChatState {
    projectId: number | null;
    taskId: number | null;
    openChat: (projectId: number, taskId: number | null) => void;
    closeChat: () => void;
}

export const useChatStore = create<ChatState>((set) => ({
    projectId: null,
    taskId: null,
    openChat: (projectId, taskId) => set({ projectId, taskId }),
    closeChat: () => set({ projectId: null, taskId: null }),
}));
