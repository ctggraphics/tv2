export interface Channel {
  id: string;
  name: string;
  category: string;
  streamUrl: string;
  backupStreamUrl?: string;
  logoUrl: string;
  epgTitle: string;
  epgDescription: string;
}

export interface User {
  id: string;
  username: string;
  role: string;
  expiresAt: string;
}

export interface AuthResponse {
  token: string;
  user: User;
  deviceId: string;
}

export interface DeviceStatus {
  valid: boolean;
  message: string;
  user?: User;
}

export interface AppSettings {
  useMockApi: boolean;
  apiBaseUrl: string;
  deviceId: string;
  rememberMe: boolean;
  lastChannelId?: string;
}
