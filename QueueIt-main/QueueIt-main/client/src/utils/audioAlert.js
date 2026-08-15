// Audio and Synthetic Speech Notification Engine

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.speechSynthesis = typeof window !== 'undefined' ? window.speechSynthesis : null;
  }

  initContext() {
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  // Play pleasant dual-tone chime
  playChime(type = 'turn') {
    try {
      this.initContext();
      if (!this.ctx) return;

      const now = this.ctx.currentTime;
      const osc1 = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      if (type === 'alert') {
        // Warning chime (Top 3 approaching)
        osc1.frequency.setValueAtTime(587.33, now); // D5
        osc1.frequency.setValueAtTime(880.00, now + 0.15); // A5
        osc2.frequency.setValueAtTime(783.99, now + 0.15); // G5
      } else {
        // Turn is now (Celebratory harmonic chime)
        osc1.frequency.setValueAtTime(523.25, now); // C5
        osc1.frequency.setValueAtTime(659.25, now + 0.12); // E5
        osc1.frequency.setValueAtTime(783.99, now + 0.24); // G5
        osc1.frequency.setValueAtTime(1046.50, now + 0.36); // C6

        osc2.frequency.setValueAtTime(329.63, now); // E4
        osc2.frequency.setValueAtTime(392.00, now + 0.12); // G4
        osc2.frequency.setValueAtTime(523.25, now + 0.24); // C5
      }

      gain.gain.setValueAtTime(0.3, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 1.2);

      osc1.connect(gain);
      osc2.connect(gain);
      gain.connect(this.ctx.destination);

      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + 1.2);
      osc2.stop(now + 1.2);
    } catch (e) {
      console.warn('Audio chime playback error:', e);
    }
  }

  // Speak announcement using Web Speech API
  speak(text) {
    try {
      if (!this.speechSynthesis || !text) return;
      
      // Cancel previous utterances to avoid queue delay
      this.speechSynthesis.cancel();

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 0.95;
      utterance.pitch = 1.05;
      utterance.volume = 1.0;

      // Select natural English voice if available
      const voices = this.speechSynthesis.getVoices();
      const naturalVoice = voices.find(v => (v.lang.includes('en') && (v.name.includes('Google') || v.name.includes('Natural') || v.name.includes('Samantha') || v.name.includes('Daniel'))));
      if (naturalVoice) {
        utterance.voice = naturalVoice;
      }

      this.speechSynthesis.speak(utterance);
    } catch (e) {
      console.warn('Speech synthesis error:', e);
    }
  }
}

export const soundEngine = new SoundEngine();
