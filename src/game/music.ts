export interface MusicTrack {
  readonly title: string;
  readonly src: string;
}

export const MUSIC_TRACKS: readonly MusicTrack[] = [
  {
    title: 'Encore raté',
    src: './assets/aistudio/Encore_rat__c33f7c76.mp3',
  },
  {
    title: 'Rage',
    src: './assets/aistudio/Rage_ad49e975.mp3',
  },
  {
    title: 'Rage Elrik, rage !',
    src: './assets/aistudio/Rage__lrik__rage___1fd9bf6a.mp3',
  },
];

export const DEFAULT_MUSIC_VOLUME = 0.36;

export function getNextTrackIndex(currentIndex: number, trackCount: number): number {
  if (trackCount <= 0) return 0;
  return ((currentIndex % trackCount) + trackCount + 1) % trackCount;
}

export class MusicPlayer {
  private audio: HTMLAudioElement | null = null;
  private index = 0;
  private muted: boolean;
  private unlocked = false;
  private consecutiveErrors = 0;
  private disposed = false;
  private onTrackChange?: (title: string) => void;

  constructor(initialMuted = false, onTrackChange?: (title: string) => void) {
    this.muted = initialMuted;
    this.onTrackChange = onTrackChange;

    if (typeof Audio !== 'undefined') {
      const el = new Audio();
      el.preload = 'auto';
      el.loop = false;
      el.volume = DEFAULT_MUSIC_VOLUME;
      el.muted = this.muted;
      el.src = MUSIC_TRACKS[0].src;
      el.addEventListener('ended', this.handleEnded);
      el.addEventListener('error', this.handleError);
      this.audio = el;
    }
  }

  private handleEnded = (): void => {
    if (this.disposed || !this.audio) return;
    this.consecutiveErrors = 0;
    this.advanceTrack(true);
  };

  private handleError = (): void => {
    if (this.disposed || !this.audio) return;
    this.consecutiveErrors += 1;
    // Prevent an infinite loop if every file fails to load
    if (this.consecutiveErrors >= MUSIC_TRACKS.length) return;
    this.advanceTrack(this.unlocked && !this.muted);
  };

  private advanceTrack(shouldPlay: boolean): void {
    if (!this.audio) return;
    this.index = getNextTrackIndex(this.index, MUSIC_TRACKS.length);
    const track = MUSIC_TRACKS[this.index];
    this.audio.src = track.src;
    this.audio.load();
    this.onTrackChange?.(track.title);
    if (shouldPlay && !this.muted) {
      this.tryPlay();
    }
  }

  private tryPlay(): void {
    if (!this.audio || this.muted || this.disposed) return;
    const promise = this.audio.play();
    if (promise && typeof promise.catch === 'function') {
      promise.catch(() => {
        // Browser autoplay policy may block until next user gesture; retry silently.
      });
    }
  }

  public unlockAndPlay(): void {
    if (this.disposed || !this.audio) return;
    this.unlocked = true;
    if (this.muted) return;
    if (this.audio.paused) {
      this.tryPlay();
    }
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (!this.audio || this.disposed) return;
    this.audio.muted = muted;
    if (muted) {
      this.audio.pause();
    } else {
      this.unlocked = true;
      this.tryPlay();
    }
  }

  public toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public getCurrentTitle(): string {
    return MUSIC_TRACKS[this.index]?.title ?? '';
  }

  public dispose(): void {
    this.disposed = true;
    if (!this.audio) return;
    this.audio.pause();
    this.audio.removeEventListener('ended', this.handleEnded);
    this.audio.removeEventListener('error', this.handleError);
    this.audio.src = '';
    this.audio = null;
  }
}
