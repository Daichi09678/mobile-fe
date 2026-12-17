import { apiClient } from '@/services/api-client';
import type { User } from '@/types/auth.types';

export interface UpdateProfilePayload {
  name: string;
  avatarUri?: string | null;
  avatarMimeType?: string | null;
  avatarFileName?: string | null;
}

export const userService = {
  async updateProfile(payload: UpdateProfilePayload) {
    const fd = new FormData();
    fd.append('name', payload.name.trim());
    if (payload.avatarUri) {
      fd.append('avatar', {
        uri: payload.avatarUri,
        type: payload.avatarMimeType || 'image/jpeg',
        name: payload.avatarFileName || 'avatar.jpg',
      } as unknown as Blob);
    }
    return apiClient<User>('/users/me', {
      method: 'PUT',
      authenticated: true,
      body: fd,
    });
  },
};
