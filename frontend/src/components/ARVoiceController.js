// AR Voice Controller - Handles voice input and TTS in AR mode
class ARVoiceController {
  constructor(onResponse) {
    this.onResponse = onResponse;
    this.isRecording = false;
    this.mediaRecorder = null;
    this.audioChunks = [];
    this.currentEmotion = null;
  }

  async startRecording() {
    if (this.isRecording) return;

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      this.mediaRecorder = new MediaRecorder(stream);
      this.audioChunks = [];

      this.mediaRecorder.ondataavailable = (event) => {
        this.audioChunks.push(event.data);
      };

      this.mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(this.audioChunks, { type: 'audio/wav' });
        await this.sendAudioToBackend(audioBlob);
        
        // Stop all tracks
        stream.getTracks().forEach(track => track.stop());
      };

      this.mediaRecorder.start();
      this.isRecording = true;
      console.log('Recording started...');
    } catch (error) {
      console.error('Error starting recording:', error);
      throw error;
    }
  }

  stopRecording() {
    if (!this.isRecording || !this.mediaRecorder) return;

    this.mediaRecorder.stop();
    this.isRecording = false;
    console.log('Recording stopped...');
  }

  async sendAudioToBackend(audioBlob) {
    try {
      const formData = new FormData();
      formData.append('audio', audioBlob, 'recording.wav');
      
      // Include current emotion if available
      if (this.currentEmotion) {
        formData.append('emotion', this.currentEmotion);
      }

      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:8000/speech/transcribe', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData
      });

      if (response.ok) {
        const data = await response.json();
        console.log('Transcription:', data.transcription);
        console.log('AI Response:', data.ai_response);
        
        // Play TTS audio
        if (data.audio_base64) {
          await this.playTTS(data.audio_base64);
        }
        
        // Callback with response
        if (this.onResponse) {
          this.onResponse({
            transcription: data.transcription,
            response: data.ai_response,
            emotion: this.currentEmotion
          });
        }
      } else {
        console.error('Failed to transcribe audio');
      }
    } catch (error) {
      console.error('Error sending audio:', error);
    }
  }

  async playTTS(audioBase64) {
    try {
      const audio = new Audio(`data:audio/wav;base64,${audioBase64}`);
      await audio.play();
      console.log('Playing TTS response...');
    } catch (error) {
      console.error('Error playing TTS:', error);
    }
  }

  setCurrentEmotion(emotion) {
    this.currentEmotion = emotion;
  }

  isCurrentlyRecording() {
    return this.isRecording;
  }

  cleanup() {
    if (this.mediaRecorder && this.isRecording) {
      this.stopRecording();
    }
  }
}

export default ARVoiceController;
