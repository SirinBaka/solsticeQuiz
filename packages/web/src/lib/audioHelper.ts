let activeAudio: HTMLAudioElement | null = null;

export function playExamAudio(src: string): void {
  try {
    if (activeAudio) {
      activeAudio.pause();
      activeAudio.currentTime = 0;
    }
    const audio = new Audio(src);
    audio.volume = 0.9;
    activeAudio = audio;
    audio.play().catch(() => {
      // Ignore autoplay restrictions or missing audio device
    });
  } catch {
    // Ignore audio errors
  }
}

export const EXAM_AUDIO = {
  START: '/audio/exam-start.mp3',
  FINISH: '/audio/exam-finish.mp3',
} as const;
