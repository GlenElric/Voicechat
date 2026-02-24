// AR Emotion Detector - Handles periodic emotion detection from video feed
class AREmotionDetector {
  constructor(videoElement, onEmotionDetected) {
    this.videoElement = videoElement;
    this.onEmotionDetected = onEmotionDetected;
    this.isRunning = false;
    this.detectionInterval = null;
    this.intervalDuration = 7000; // 7 seconds
    this.currentEmotion = null;
  }

  start() {
    if (this.isRunning) return;
    
    this.isRunning = true;
    console.log('Starting emotion detection (every 7-8 seconds)');
    
    // Detect immediately
    this.detectEmotion();
    
    // Then detect every 7-8 seconds (randomize slightly for natural feel)
    this.scheduleNextDetection();
  }

  scheduleNextDetection() {
    if (!this.isRunning) return;
    
    // Random interval between 7-8 seconds
    const interval = 7000 + Math.random() * 1000;
    
    this.detectionInterval = setTimeout(() => {
      this.detectEmotion();
      this.scheduleNextDetection();
    }, interval);
  }

  async detectEmotion() {
    if (!this.videoElement || !this.isRunning) return;

    try {
      // Capture frame from video
      const canvas = document.createElement('canvas');
      canvas.width = this.videoElement.videoWidth;
      canvas.height = this.videoElement.videoHeight;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(this.videoElement, 0, 0);

      // Convert to blob
      const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.8));
      
      // Send to backend
      const formData = new FormData();
      formData.append('image', blob, 'emotion.jpg');

      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:8000/emotion/analyze', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData
      });

      if (response.ok) {
        const data = await response.json();
        this.currentEmotion = data.dominant_emotion;
        
        if (this.onEmotionDetected) {
          this.onEmotionDetected(data);
        }
        
        console.log('Emotion detected:', data.dominant_emotion);
      }
    } catch (error) {
      console.error('Error detecting emotion:', error);
    }
  }

  stop() {
    this.isRunning = false;
    if (this.detectionInterval) {
      clearTimeout(this.detectionInterval);
      this.detectionInterval = null;
    }
  }

  getCurrentEmotion() {
    return this.currentEmotion;
  }

  setIntervalDuration(duration) {
    this.intervalDuration = duration;
  }
}

export default AREmotionDetector;
