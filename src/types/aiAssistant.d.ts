declare module '@/api/aiAssistant.js' {
  export const SaveAIAssistant: (data: Record<string, unknown>) => Promise<unknown>;
  export const GetAIAssistantList: (data?: Record<string, unknown>) => Promise<unknown>;
}
