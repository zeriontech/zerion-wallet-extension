export type NotificationWindowProps<T> = {
  route: string;
  type?: 'dialog' | 'popup';
  search?: string;
  width?: number;
  height?: number;
  tabId: number | null;
  requestId: string;
  onDismiss: (error?: { code: number; message: string }) => void;
  onResolve: (data: T) => void;
};
