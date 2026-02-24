import React, { useState, useRef, useEffect } from 'react';
import './App.css';
import CuteAvatar from './components/CuteAvatar';
import SpacebarIndicator from './components/SpacebarIndicator';
import Loader from './components/Loader';
import Login from './components/Login';
import Signup from './components/Signup';
import { useAuth } from './context/AuthContext';
import API_BASE_URL from './config';

function App() {
  const { isAuthenticated, loading: authLoading, user, token, logout } = useAuth();
  const [showSignup, setShowSignup] = useState(false);
  const [greetingPlayed, setGreetingPlayed] = useState(false);
  
  const [emotion, setEmotion] = useState('neutral');
  const [isRecording, setIsRecording] = useState(false);
  const [avatarState, setAvatarState] = useState('idle');
  const [isProcessing, setIsProcessing] = useState(false);
  const mediaRecorderRef = useRef(null);

  // Play greeting when user logs in
  useEffect(() => {
    if (isAuthenticated && !greetingPlayed && user) {
      playLoginGreeting();
    }
  }, [isAuthenticated, user]);

  // Push-to-talk: Spacebar event listeners
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.code === 'Space' && !e.repeat && !isRecording && !isProcessing) {
        e.preventDefault();
        startRecording();
      }
    };

    const handleKeyUp = (e) => {
      if (e.code === 'Space' && isRecording) {
        e.preventDefault();
        stopRecordingAndProcess();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [isRecording, isProcessing]);

  const playLoginGreeting = async () => {
    try {
      setAvatarState('speaking');
      const response = await fetch(`${API_BASE_URL}/greeting/initial`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      if (response.ok) {
        const data = await response.json();
        const audio = new Audio(`data:audio/wav;base64,${data.audio_base64}`);
        audio.play();
        audio.onended = () => {
          setAvatarState('idle');
          setGreetingPlayed(true);
        };
      }
    } catch (error) {
      console.error('Error playing greeting:', error);
      setAvatarState('idle');
      setGreetingPlayed(true);
    }
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      const chunks = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunks.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        processAudioAndRespond(chunks);
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
      setAvatarState('listening');
    } catch (error) {
      console.error('Error accessing microphone:', error);
      alert('Error accessing microphone. Please check permissions.');
    }
  };

  const stopRecordingAndProcess = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      setAvatarState('thinking');
    }
  };

  const blobToBase64 = (blob) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result.split(',')[1]);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  };

  const playAudio = (base64Audio) => {
    const audio = new Audio(`data:audio/mpeg;base64,${base64Audio}`);
    audio.play();
    audio.onended = () => setAvatarState('idle');
    setAvatarState('speaking');
  };

  const processAudioAndRespond = async (chunks) => {
    setIsProcessing(true);
    const blob = new Blob(chunks, { type: 'audio/webm' });
    
    try {
      const base64Audio = await blobToBase64(blob);
      const response = await fetch(`${API_BASE_URL}/speech/transcribe`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ audio: base64Audio, emotion: emotion }),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      
      if (data.emotion) {
        setEmotion(data.emotion);
      }
      
      setIsProcessing(false);

      if (data.audio_base64) {
        playAudio(data.audio_base64);
      } else {
        setAvatarState('idle');
      }
    } catch (error) {
      console.error('Error processing audio:', error);
      alert('Error processing your message. Please try again.');
      setAvatarState('idle');
      setIsProcessing(false);
    }
  };

  // Show loading screen while checking authentication
  if (authLoading) {
    return (
      <div className="App">
        <div className="loading-screen">
          <Loader />
        </div>
      </div>
    );
  }

  // Show login/signup if not authenticated
  if (!isAuthenticated) {
    return (
      <div className="App">
        {showSignup ? (
          <Signup onSwitchToLogin={() => setShowSignup(false)} />
        ) : (
          <Login onSwitchToSignup={() => setShowSignup(true)} />
        )}
      </div>
    );
  }

  // Main app for authenticated users
  return (
    <div className="App">
      <div className="main-interface">
        <header className="header-section">
          <div className="title-brand">
            Voice Agent
          </div>
          <div className="user-info">
            <span>{user?.full_name || user?.username}</span>
          </div>
          <button className="logout-btn" onClick={logout}>
            Logout
          </button>
        </header>

        <section className="avatar-display">
          <CuteAvatar emotion={emotion} state={avatarState} />
          {isProcessing && <Loader />}
        </section>

        <section className="interaction-section">
          <SpacebarIndicator isRecording={isRecording} />
        </section>
      </div>
    </div>
  );
}

export default App;