import { useCallback, useRef } from 'react';
import { socketService } from '../services/socket';

export const useTyping = (chatId: string) => {
  const typingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isTypingRef = useRef(false);

  const startTyping = useCallback(() => {
    if (!isTypingRef.current) {
      isTypingRef.current = true;
      socketService.emit('typing:start', chatId);
    }

    if (typingTimerRef.current) clearTimeout(typingTimerRef.current);

    typingTimerRef.current = setTimeout(() => {
      isTypingRef.current = false;
      socketService.emit('typing:stop', chatId);
    }, 2000);
  }, [chatId]);

  const stopTyping = useCallback(() => {
    if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    if (isTypingRef.current) {
      isTypingRef.current = false;
      socketService.emit('typing:stop', chatId);
    }
  }, [chatId]);

  return { startTyping, stopTyping };
};
