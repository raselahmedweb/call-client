import { api } from './api';
import type { UploadedMedia } from '../types';

export const mediaService = {
  async uploadFile(uri: string, mimeType: string): Promise<UploadedMedia> {
    const formData = new FormData();
    const filename = uri.split('/').pop() ?? 'upload';
    formData.append('file', { uri, name: filename, type: mimeType } as any);
    return api.upload<UploadedMedia>('/media/upload', formData);
  },
};
