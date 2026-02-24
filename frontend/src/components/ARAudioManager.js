// AR Audio Manager - Handles ambient sounds for different scenes
class ARAudioManager {
  constructor() {
    this.currentAudio = null;
    this.sounds = {
      beach: '/sounds/beach-waves.wav',
      forest: '/sounds/forest-birds.wav',
      mountains: '/sounds/mountain-wind.wav',
      stars: '/sounds/stars-ambience.wav',
      zen: '/sounds/zen-garden.wav',
      underwater: '/sounds/underwater.wav'
    };
    this.audioCache = {};
  }

  preloadSounds() {
    // Preload all sounds with error handling
    Object.keys(this.sounds).forEach(scene => {
      const audio = new Audio(this.sounds[scene]);
      audio.preload = 'auto';
      audio.loop = true;
      audio.volume = 0.3;
      
      // Handle loading errors gracefully
      audio.onerror = () => {
        console.warn(`Failed to load sound for ${scene}. Using silence.`);
      };
      
      this.audioCache[scene] = audio;
    });
  }

  playSceneSound(sceneType) {
    // Stop current sound
    if (this.currentAudio) {
      this.fadeOut(this.currentAudio, () => {
        this.currentAudio.pause();
        this.currentAudio.currentTime = 0;
      });
    }

    // Play new sound
    const audio = this.audioCache[sceneType];
    if (audio) {
      audio.currentTime = 0;
      audio.volume = 0;
      audio.play().catch(err => console.log('Audio play failed:', err));
      this.fadeIn(audio);
      this.currentAudio = audio;
    }
  }

  fadeIn(audio, duration = 1000) {
    const targetVolume = 0.3;
    const steps = 20;
    const stepDuration = duration / steps;
    const volumeIncrement = targetVolume / steps;
    let currentStep = 0;

    const interval = setInterval(() => {
      if (currentStep >= steps) {
        clearInterval(interval);
        audio.volume = targetVolume;
      } else {
        audio.volume = Math.min(volumeIncrement * currentStep, targetVolume);
        currentStep++;
      }
    }, stepDuration);
  }

  fadeOut(audio, callback, duration = 1000) {
    const steps = 20;
    const stepDuration = duration / steps;
    const volumeDecrement = audio.volume / steps;
    let currentStep = 0;

    const interval = setInterval(() => {
      if (currentStep >= steps) {
        clearInterval(interval);
        audio.volume = 0;
        if (callback) callback();
      } else {
        audio.volume = Math.max(audio.volume - volumeDecrement, 0);
        currentStep++;
      }
    }, stepDuration);
  }

  stopAll() {
    if (this.currentAudio) {
      this.currentAudio.pause();
      this.currentAudio.currentTime = 0;
      this.currentAudio = null;
    }
  }

  setVolume(volume) {
    if (this.currentAudio) {
      this.currentAudio.volume = Math.max(0, Math.min(1, volume));
    }
  }
}

export default ARAudioManager;
