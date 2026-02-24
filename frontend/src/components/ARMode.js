import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { SelfieSegmentation } from '@mediapipe/selfie_segmentation';
import './ARMode.css';

const ARMode = ({ onClose }) => {
  const containerRef = useRef(null);
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [currentScene, setCurrentScene] = useState('beach');
  // const [isAnalyzing, setIsAnalyzing] = useState(true); // Removed unused state if not needed, or keep it
  const [isAnalyzing, setIsAnalyzing] = useState(true);
  const sceneRef = useRef(null);
  const rendererRef = useRef(null);
  const cameraRef = useRef(null);
  const animationIdRef = useRef(null);
  const audioContextRef = useRef(null);
  const currentSoundRef = useRef(null);
  const segmentationRef = useRef(null);
  const compositeCanvasRef = useRef(null);
  const isMountedRef = useRef(true);
  
  // Emotion detection and voice interaction state
  const [currentEmotion, setCurrentEmotion] = useState('neutral');
  const [isRecording, setIsRecording] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [aiResponse, setAiResponse] = useState(null);
  const emotionIntervalRef = useRef(null);
  const mediaRecorderRef = useRef(null);

  // Scene templates (4 scenes only)
  const scenes = {
    beach: {
      name: 'Beach Sunset',
      description: 'Calm waves and warm sunset',
      emoji: '🏖️',
      backgroundColor: 0xFFB347,
      ambientColor: 0xFFE5B4
    },
    forest: {
      name: 'Forest Clearing',
      description: 'Peaceful trees and nature sounds',
      emoji: '🌲',
      backgroundColor: 0x87CEEB,
      ambientColor: 0x90EE90
    },
    mountains: {
      name: 'Mountain Peak',
      description: 'Clear sky and vast views',
      emoji: '⛰️',
      backgroundColor: 0x87CEEB,
      ambientColor: 0xE0F6FF
    },
    stars: {
      name: 'Starry Night',
      description: 'Twinkling stars and aurora',
      emoji: '🌌',
      backgroundColor: 0x000428,
      ambientColor: 0x004e92
    }
  };

  useEffect(() => {
    initAR();
    return () => {
      console.log('🧹 Cleaning up AR Mode...');
      isMountedRef.current = false;
      stopEmotionDetection();
      
      // Stop animation loop
      if (animationIdRef.current) {
        cancelAnimationFrame(animationIdRef.current);
      }
      
      // Stop video stream
      if (videoRef.current && videoRef.current.srcObject) {
        videoRef.current.srcObject.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  useEffect(() => {
    if (sceneRef.current && rendererRef.current) {
      createScene(currentScene);
      playAmbientSound(currentScene);
    }
  }, [currentScene]);

  const initAR = async () => {
    console.log('🚀 ========== INITIALIZING AR MODE ==========');
    console.log('📦 Refs check:', {
      containerRef: !!containerRef.current,
      videoRef: !!videoRef.current,
      canvasRef: !!canvasRef.current,
      compositeCanvasRef: !!compositeCanvasRef.current
    });
    
    try {
      // Get camera access
      console.log('📹 Requesting camera...');
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: 1280, height: 720 }
      });
      
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        
        // Wait for video metadata to load before playing
        await new Promise((resolve) => {
          videoRef.current.onloadedmetadata = () => {
            console.log('📹 Video metadata loaded:', videoRef.current.videoWidth, 'x', videoRef.current.videoHeight);
            videoRef.current.play()
              .then(() => {
                console.log('✅ Video playing successfully');
                resolve();
              })
              .catch(err => {
                console.error('❌ Video play error:', err);
                resolve(); // Continue anyway
              });
          };
        });
      }

      // Initialize Three.js
      console.log('🎨 Initializing Three.js...');
      initThreeJS();
      
      // Initialize Selfie Segmentation
      console.log('🎭 Initializing Selfie Segmentation...');
      await initSelfieSegmentation();
      
      // Simulate environment analysis
      setTimeout(() => {
        setIsAnalyzing(false);
        analyzeEnvironment();
        
        // Start emotion detection
        startEmotionDetection();
        console.log('😊 Emotion detection started (7-8 second intervals)');
        
        console.log('✅ ========== AR MODE READY ==========');
      }, 2000);
    } catch (error) {
      console.error('❌ Error initializing AR:', error);
      alert('Camera access required for AR mode');
    }
  };

  // Emotion Detection Functions
  const captureFrameForEmotion = () => {
    if (!videoRef.current) return null;
    
    const canvas = document.createElement('canvas');
    canvas.width = videoRef.current.videoWidth;
    canvas.height = videoRef.current.videoHeight;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(videoRef.current, 0, 0);
    return canvas.toDataURL('image/jpeg').split(',')[1];
  };

  const detectEmotion = async () => {
    try {
      const imageData = captureFrameForEmotion();
      if (!imageData) return;

      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:8000/emotion/analyze', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ image: imageData }),
      });

      if (response.ok) {
        const data = await response.json();
        setCurrentEmotion(data.dominant_emotion || data.emotion || 'neutral');
        console.log('😊 Emotion detected:', data.dominant_emotion);
      }
    } catch (error) {
      console.error('❌ Error detecting emotion:', error);
    }
  };

  const startEmotionDetection = () => {
    // Run emotion detection every 7-8 seconds (randomized)
    const runDetection = () => {
      detectEmotion();
      const nextInterval = 7000 + Math.random() * 1000; // 7-8 seconds
      emotionIntervalRef.current = setTimeout(runDetection, nextInterval);
    };
    
    // Start first detection after 2 seconds
    setTimeout(runDetection, 2000);
  };

  const stopEmotionDetection = () => {
    if (emotionIntervalRef.current) {
      clearTimeout(emotionIntervalRef.current);
      emotionIntervalRef.current = null;
    }
  };

  // Voice Recording Functions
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
      console.log('🎤 Recording started');
    } catch (error) {
      console.error('❌ Error accessing microphone:', error);
      alert('Error accessing microphone. Please check permissions.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      setIsProcessing(true);
      console.log('⏹️ Recording stopped, processing...');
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

  const processAudioAndRespond = async (chunks) => {
    const blob = new Blob(chunks, { type: 'audio/webm' });
    
    try {
      const base64Audio = await blobToBase64(blob);
      const token = localStorage.getItem('token');
      
      const response = await fetch('http://localhost:8000/speech/transcribe', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ 
          audio: base64Audio, 
          emotion: currentEmotion 
        }),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      setIsProcessing(false);

      // Display AI response
      if (data.chat_response) {
        setAiResponse(data.chat_response);
        setTimeout(() => setAiResponse(null), 5000); // Hide after 5 seconds
      }

      // Play TTS audio
      if (data.audio_base64) {
        const audio = new Audio(`data:audio/mpeg;base64,${data.audio_base64}`);
        audio.play();
        console.log('🔊 Playing TTS response');
      }
    } catch (error) {
      console.error('❌ Error processing audio:', error);
      alert('Error processing your message. Please try again.');
      setIsProcessing(false);
    }
  };

  const initSelfieSegmentation = async () => {
    console.log('Initializing Selfie Segmentation...');
    const selfieSegmentation = new SelfieSegmentation({
      locateFile: (file) => {
        return `https://cdn.jsdelivr.net/npm/@mediapipe/selfie_segmentation/${file}`;
      }
    });

    selfieSegmentation.setOptions({
      modelSelection: 1,
    });

    selfieSegmentation.onResults(onSegmentationResults);
    segmentationRef.current = selfieSegmentation;

    // Start processing loop
    let frameCount = 0;
    const processVideo = async () => {
      console.log('🔵 processVideo called! isMounted:', isMountedRef.current, 'hasVideo:', !!videoRef.current, 'hasSegmentation:', !!segmentationRef.current);
      
      if (!isMountedRef.current) return;

      if (videoRef.current && segmentationRef.current) {
        try {
          frameCount++;
          if (frameCount === 1 || frameCount % 60 === 0) {
            console.log(`🎬 Processing frame ${frameCount}, sending to segmentation...`);
          }
          await segmentationRef.current.send({ image: videoRef.current });
        } catch (error) {
          console.error("❌ SelfieSegmentation error:", error);
        }
      } else {
        console.warn('❌ Missing refs in processVideo:', {
          videoRef: !!videoRef.current,
          segmentationRef: !!segmentationRef.current
        });
      }
      
      if (isMountedRef.current) {
         requestAnimationFrame(processVideo);
      }
    };
    
    // Start loop - video should be ready by now
    console.log('🎥 Starting segmentation loop, video ready state:', videoRef.current?.readyState);
    
    // CRITICAL: Ensure isMounted is true before starting loop
    isMountedRef.current = true;
    console.log('✅ Set isMountedRef.current = true');
    
    if (videoRef.current) {
      if (videoRef.current.readyState >= 2) {
        console.log('✅ Video ready, starting segmentation immediately');
        console.log('👉 About to call processVideo()...');
        processVideo();
        console.log('✅ processVideo() called!');
      } else {
        console.log('⏳ Waiting for video loadeddata...');
        videoRef.current.onloadeddata = () => {
          console.log('✅ Video loaded, starting segmentation');
          processVideo();
        };
      }
    } else {
      console.error('❌ videoRef.current is null!');
    }
  };

  const onSegmentationResults = (results) => {
    if (!compositeCanvasRef.current || !videoRef.current || !canvasRef.current) {
      console.warn('⚠️ Segmentation results but canvases missing');
      return;
    }

    const compositeCtx = compositeCanvasRef.current.getContext('2d');
    const width = compositeCanvasRef.current.width;
    const height = compositeCanvasRef.current.height;

    // Log first time only
    if (!window.segmentationStarted) {
      console.log('🎭 Segmentation drawing started!', width, 'x', height);
      window.segmentationStarted = true;
    }

    compositeCtx.save();
    compositeCtx.clearRect(0, 0, width, height);

    // 1. Draw the 3D Scene (Background)
    compositeCtx.drawImage(canvasRef.current, 0, 0, width, height);

    // 2. Prepare for masking
    compositeCtx.globalCompositeOperation = 'source-over';

    // 3. Draw the segmentation mask
    // We create a temporary canvas for the mask if needed, but here we can use the results directly
    // The results.segmentationMask is an ImageBitmap or similar
    
    // Create a "cutout" of the user
    // We want the user to be visible where the mask is, and transparent elsewhere
    // But we want to draw the user ON TOP of the 3D scene
    
    // Strategy:
    // Draw the user video, but use the mask to make the background transparent
    
    // Create an offscreen canvas for the masked user if performance allows, 
    // or use globalCompositeOperation magic.
    
    // Simpler approach for "Green Screen":
    // We want: Output = 3D_Background + (User_Video * Mask)
    
    // Draw 3D background (already done above)
    
    // Draw User Video masked
    // We need to mirror the user video to match the mirror effect
    compositeCtx.translate(width, 0);
    compositeCtx.scale(-1, 1);
    
    // Draw the mask
    compositeCtx.globalCompositeOperation = 'destination-out';
    compositeCtx.drawImage(results.segmentationMask, 0, 0, width, height);
    
    // Draw the video, but only where the mask was NOT drawn? 
    // No, 'destination-out' removes content.
    // Let's try a different composition:
    
    // A. Draw 3D Background (done)
    // B. Draw User Video (masked)
    
    // To draw user video masked:
    // 1. Draw mask
    // 2. Source-in video?
    
    // Let's use a temporary canvas for the user layer to ensure correct blending with background
    const userCanvas = document.createElement('canvas');
    userCanvas.width = width;
    userCanvas.height = height;
    const userCtx = userCanvas.getContext('2d');
    
    userCtx.translate(width, 0);
    userCtx.scale(-1, 1);
    
    // Draw mask
    userCtx.drawImage(results.segmentationMask, 0, 0, width, height);
    
    // Keep only the opaque part of the mask (the person)
    userCtx.globalCompositeOperation = 'source-in';
    userCtx.drawImage(results.image, 0, 0, width, height);
    
    // Now draw this user layer onto the main composite canvas
    compositeCtx.restore(); // Restore from mirror transform
    compositeCtx.drawImage(userCanvas, 0, 0);
    
  };

  const initThreeJS = () => {
    if (!containerRef.current) return;

    // Create scene
    const scene = new THREE.Scene();
    sceneRef.current = scene;

    // Create camera
    const camera = new THREE.PerspectiveCamera(
      75,
      window.innerWidth / window.innerHeight,
      0.1,
      1000
    );
    camera.position.z = 5;
    cameraRef.current = camera;

    // Set canvas dimensions
    const width = window.innerWidth;
    const height = window.innerHeight;
    
    if (canvasRef.current) {
      canvasRef.current.width = width;
      canvasRef.current.height = height;
    }
    
    if (compositeCanvasRef.current) {
      compositeCanvasRef.current.width = width;
      compositeCanvasRef.current.height = height;
    }

    // Create renderer
    const renderer = new THREE.WebGLRenderer({
      canvas: canvasRef.current,
      alpha: true,
      antialias: true
    });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(window.devicePixelRatio);
    rendererRef.current = renderer;

    // Create initial scene
    createScene(currentScene);

    // Start animation loop
    animate();
  };

  const createScene = (sceneType) => {
    console.log('Creating scene:', sceneType);
    if (!sceneRef.current) return;

    const scene = sceneRef.current;
    const sceneConfig = scenes[sceneType];

    // Clear existing objects
    while (scene.children.length > 0) {
      scene.remove(scene.children[0]);
    }

    // Set background
    scene.background = new THREE.Color(sceneConfig.backgroundColor);

    // Add ambient light
    const ambientLight = new THREE.AmbientLight(sceneConfig.ambientColor, 0.6);
    scene.add(ambientLight);

    // Add directional light
    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
    directionalLight.position.set(5, 10, 5);
    scene.add(directionalLight);

    // Create scene-specific elements (4 scenes only)
    switch (sceneType) {
      case 'beach':
        createBeachScene(scene);
        break;
      case 'forest':
        createForestScene(scene);
        break;
      case 'mountains':
        createMountainScene(scene);
        break;
      case 'stars':
        createStarryScene(scene);
        break;
      default:
        console.warn('Unknown scene type:', sceneType);
    }
  };

  const createBeachScene = (scene) => {
    // Realistic sky gradient
    const skyGeometry = new THREE.SphereGeometry(100, 32, 32);
    const skyMaterial = new THREE.ShaderMaterial({
      uniforms: {
        topColor: { value: new THREE.Color(0xFFB347) },
        bottomColor: { value: new THREE.Color(0xFF6B6B) },
      },
      vertexShader: `
        varying vec3 vWorldPosition;
        void main() {
          vec4 worldPosition = modelMatrix * vec4(position, 1.0);
          vWorldPosition = worldPosition.xyz;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 topColor;
        uniform vec3 bottomColor;
        varying vec3 vWorldPosition;
        void main() {
          float h = normalize(vWorldPosition).y;
          gl_FragColor = vec4(mix(bottomColor, topColor, max(h, 0.0)), 1.0);
        }
      `,
      side: THREE.BackSide
    });
    const sky = new THREE.Mesh(skyGeometry, skyMaterial);
    scene.add(sky);

    // Realistic ocean with waves
    const oceanGeometry = new THREE.PlaneGeometry(100, 100, 64, 64);
    const vertices = oceanGeometry.attributes.position.array;
    for (let i = 0; i < vertices.length; i += 3) {
      const x = vertices[i];
      const y = vertices[i + 1];
      vertices[i + 2] = Math.sin(x * 0.1) * 0.3 + Math.cos(y * 0.1) * 0.3;
    }
    oceanGeometry.attributes.position.needsUpdate = true;
    oceanGeometry.computeVertexNormals();

    const oceanMaterial = new THREE.MeshStandardMaterial({
      color: 0x006994,
      metalness: 0.9,
      roughness: 0.1,
      transparent: true,
      opacity: 0.9,
      envMapIntensity: 1.5
    });
    const ocean = new THREE.Mesh(oceanGeometry, oceanMaterial);
    ocean.rotation.x = -Math.PI / 2;
    ocean.position.y = -2;
    scene.add(ocean);

    // Sand/beach
    const sandGeometry = new THREE.PlaneGeometry(100, 20);
    const sandMaterial = new THREE.MeshStandardMaterial({
      color: 0xF4E4C1,
      roughness: 0.9,
      metalness: 0.1
    });
    const sand = new THREE.Mesh(sandGeometry, sandMaterial);
    sand.rotation.x = -Math.PI / 2;
    sand.position.set(0, -1.9, 10);
    scene.add(sand);

    // Realistic sun
    const sunLight = new THREE.PointLight(0xFFAA00, 2, 100);
    sunLight.position.set(-15, 5, -25);
    scene.add(sunLight);

    // Sun sphere
    const sunGeometry = new THREE.SphereGeometry(3, 32, 32);
    const sunMaterial = new THREE.MeshStandardMaterial({
      color: 0xFFA500,
      emissive: 0xFFAA00,
      emissiveIntensity: 1,
      roughness: 0.4,
      metalness: 0.8
    });
    const sun = new THREE.Mesh(sunGeometry, sunMaterial);
    sun.position.copy(sunLight.position);
    scene.add(sun);

    // Atmospheric glow
    const glowGeometry = new THREE.SphereGeometry(4, 32, 32);
    const glowMaterial = new THREE.ShaderMaterial({
      uniforms: {
        glowColor: { value: new THREE.Color(0xFFD700) }
      },
      vertexShader: `
        varying vec3 vNormal;
        void main() {
          vNormal = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 glowColor;
        varying vec3 vNormal;
        void main() {
          float intensity = pow(0.7 - dot(vNormal, vec3(0.0, 0.0, 1.0)), 2.0);
          gl_FragColor = vec4(glowColor, 1.0) * intensity;
        }
      `,
      side: THREE.BackSide,
      blending: THREE.AdditiveBlending,
      transparent: true
    });
    const glow = new THREE.Mesh(glowGeometry, glowMaterial);
    glow.position.copy(sun.position);
    scene.add(glow);

    // Add ambient warm lighting
    const ambientLight = new THREE.AmbientLight(0xFFE5B4, 0.6);
    scene.add(ambientLight);

    // Hemisphere light for realistic sky lighting
    const hemiLight = new THREE.HemisphereLight(0xFFB347, 0x4A90E2, 0.5);
    scene.add(hemiLight);
  };

  const createForestScene = (scene) => {
    // Realistic sky
    const skyGeometry = new THREE.SphereGeometry(100, 32, 32);
    const skyMaterial = new THREE.MeshBasicMaterial({
      color: 0x87CEEB,
      side: THREE.BackSide
    });
    const sky = new THREE.Mesh(skyGeometry, skyMaterial);
    scene.add(sky);

    // Forest floor with grass texture
    const groundGeometry = new THREE.PlaneGeometry(100, 100, 32, 32);
    const vertices = groundGeometry.attributes.position.array;
    for (let i = 0; i < vertices.length; i += 3) {
      vertices[i + 2] = Math.random() * 0.2;
    }
    groundGeometry.attributes.position.needsUpdate = true;
    groundGeometry.computeVertexNormals();

    const groundMaterial = new THREE.MeshStandardMaterial({
      color: 0x2D5016,
      roughness: 0.9,
      metalness: 0.1
    });
    const ground = new THREE.Mesh(groundGeometry, groundMaterial);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -2;
    scene.add(ground);

    // Create realistic trees with better geometry
    for (let i = 0; i < 30; i++) {
      const tree = createRealisticTree();
      const angle = (i / 30) * Math.PI * 2;
      const radius = 10 + Math.random() * 15;
      tree.position.set(
        Math.cos(angle) * radius + (Math.random() - 0.5) * 5,
        -2,
        Math.sin(angle) * radius + (Math.random() - 0.5) * 5
      );
      tree.scale.set(
        0.8 + Math.random() * 0.4,
        0.8 + Math.random() * 0.6,
        0.8 + Math.random() * 0.4
      );
      scene.add(tree);
    }

    // Add fog for depth
    scene.fog = new THREE.Fog(0x87CEEB, 10, 50);

    // Natural forest lighting
    const sunLight = new THREE.DirectionalLight(0xFFFFCC, 0.8);
    sunLight.position.set(10, 20, 10);
    scene.add(sunLight);

    const ambientLight = new THREE.AmbientLight(0x90EE90, 0.5);
    scene.add(ambientLight);

    // Hemisphere light for natural sky
    const hemiLight = new THREE.HemisphereLight(0x87CEEB, 0x2D5016, 0.6);
    scene.add(hemiLight);
  };

  const createRealisticTree = () => {
    const tree = new THREE.Group();

    // Realistic trunk with texture
    const trunkGeometry = new THREE.CylinderGeometry(0.3, 0.5, 4, 8);
    const trunkMaterial = new THREE.MeshStandardMaterial({
      color: 0x4A3728,
      roughness: 0.9,
      metalness: 0.1
    });
    const trunk = new THREE.Mesh(trunkGeometry, trunkMaterial);
    trunk.position.y = 2;
    tree.add(trunk);

    // Realistic foliage with multiple layers
    for (let i = 0; i < 3; i++) {
      const foliageGeometry = new THREE.SphereGeometry(1.5 - i * 0.3, 8, 8);
      const foliageMaterial = new THREE.MeshStandardMaterial({
        color: 0x228B22,
        roughness: 0.8,
        metalness: 0
      });
      const foliage = new THREE.Mesh(foliageGeometry, foliageMaterial);
      foliage.position.y = 4 + i * 0.8;
      foliage.scale.set(1 + Math.random() * 0.3, 1, 1 + Math.random() * 0.3);
      tree.add(foliage);
    }

    return tree;
  };

  const createMountainScene = (scene) => {
    // Realistic sky
    const skyGeometry = new THREE.SphereGeometry(100, 32, 32);
    const skyMaterial = new THREE.ShaderMaterial({
      uniforms: {
        topColor: { value: new THREE.Color(0x0077BE) },
        bottomColor: { value: new THREE.Color(0xE0F6FF) },
      },
      vertexShader: `
        varying vec3 vWorldPosition;
        void main() {
          vec4 worldPosition = modelMatrix * vec4(position, 1.0);
          vWorldPosition = worldPosition.xyz;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 topColor;
        uniform vec3 bottomColor;
        varying vec3 vWorldPosition;
        void main() {
          float h = normalize(vWorldPosition).y;
          gl_FragColor = vec4(mix(bottomColor, topColor, max(h, 0.0)), 1.0);
        }
      `,
      side: THREE.BackSide
    });
    const sky = new THREE.Mesh(skyGeometry, skyMaterial);
    scene.add(sky);

    // Create realistic mountains with snow caps
    for (let i = 0; i < 7; i++) {
      const height = 8 + i * 1.5;
      const mountainGeometry = new THREE.ConeGeometry(4 + i * 0.5, height, 6);
      
      // Rocky mountain material
      const mountainMaterial = new THREE.MeshStandardMaterial({
        color: 0x696969,
        roughness: 0.9,
        metalness: 0.1
      });
      const mountain = new THREE.Mesh(mountainGeometry, mountainMaterial);
      mountain.position.set(i * 6 - 18, -2 + height / 2, -20 - i * 2);
      mountain.rotation.y = Math.random() * Math.PI;
      scene.add(mountain);

      // Snow cap
      if (height > 10) {
        const snowGeometry = new THREE.ConeGeometry(3 + i * 0.3, height * 0.3, 6);
        const snowMaterial = new THREE.MeshStandardMaterial({
          color: 0xFFFFFF,
          roughness: 0.3,
          metalness: 0.2
        });
        const snow = new THREE.Mesh(snowGeometry, snowMaterial);
        snow.position.set(mountain.position.x, mountain.position.y + height * 0.35, mountain.position.z);
        scene.add(snow);
      }
    }

    // Mountain fog
    scene.fog = new THREE.Fog(0xE0F6FF, 15, 60);

    // Bright sun
    const sunLight = new THREE.DirectionalLight(0xFFFFFF, 1.2);
    sunLight.position.set(20, 30, -10);
    scene.add(sunLight);

    const ambientLight = new THREE.AmbientLight(0xE0F6FF, 0.6);
    scene.add(ambientLight);
  };

  const createStarryScene = (scene) => {
    // Deep space background
    const skyGeometry = new THREE.SphereGeometry(100, 32, 32);
    const skyMaterial = new THREE.ShaderMaterial({
      uniforms: {
        topColor: { value: new THREE.Color(0x000428) },
        bottomColor: { value: new THREE.Color(0x004e92) },
      },
      vertexShader: `
        varying vec3 vWorldPosition;
        void main() {
          vec4 worldPosition = modelMatrix * vec4(position, 1.0);
          vWorldPosition = worldPosition.xyz;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 topColor;
        uniform vec3 bottomColor;
        varying vec3 vWorldPosition;
        void main() {
          float h = normalize(vWorldPosition).y;
          gl_FragColor = vec4(mix(bottomColor, topColor, max(h, 0.0)), 1.0);
        }
      `,
      side: THREE.BackSide
    });
    const sky = new THREE.Mesh(skyGeometry, skyMaterial);
    scene.add(sky);

    // Create realistic stars with varying sizes
    const starGeometry = new THREE.BufferGeometry();
    const starVertices = [];
    const starSizes = [];
    
    for (let i = 0; i < 2000; i++) {
      const x = (Math.random() - 0.5) * 150;
      const y = (Math.random() - 0.5) * 150;
      const z = (Math.random() - 0.5) * 150;
      starVertices.push(x, y, z);
      starSizes.push(Math.random() * 2 + 0.5);
    }

    starGeometry.setAttribute('position', new THREE.Float32BufferAttribute(starVertices, 3));
    starGeometry.setAttribute('size', new THREE.Float32BufferAttribute(starSizes, 1));

    const starMaterial = new THREE.PointsMaterial({
      color: 0xFFFFFF,
      size: 0.15,
      sizeAttenuation: true,
      transparent: true,
      opacity: 0.9,
      map: createStarTexture()
    });

    const stars = new THREE.Points(starGeometry, starMaterial);
    scene.add(stars);

    // Add some brighter stars
    for (let i = 0; i < 20; i++) {
      const starLight = new THREE.PointLight(0xFFFFFF, 0.3, 30);
      starLight.position.set(
        (Math.random() - 0.5) * 80,
        (Math.random() - 0.5) * 80,
        (Math.random() - 0.5) * 80
      );
      scene.add(starLight);
    }

    // Ambient starlight
    const ambientLight = new THREE.AmbientLight(0x004e92, 0.3);
    scene.add(ambientLight);
  };

  const createStarTexture = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 32;
    canvas.height = 32;
    const ctx = canvas.getContext('2d');
    
    const gradient = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
    gradient.addColorStop(0, 'rgba(255,255,255,1)');
    gradient.addColorStop(0.2, 'rgba(255,255,255,0.8)');
    gradient.addColorStop(0.4, 'rgba(255,255,255,0.3)');
    gradient.addColorStop(1, 'rgba(255,255,255,0)');
    
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 32, 32);
    
    const texture = new THREE.CanvasTexture(canvas);
    return texture;
  };

  const createZenScene = (scene) => {
    // Soft sky
    const skyGeometry = new THREE.SphereGeometry(100, 32, 32);
    const skyMaterial = new THREE.MeshBasicMaterial({
      color: 0xF5F5DC,
      side: THREE.BackSide
    });
    const sky = new THREE.Mesh(skyGeometry, skyMaterial);
    scene.add(sky);

    // Zen garden sand/gravel with raked patterns
    const groundGeometry = new THREE.PlaneGeometry(40, 40, 64, 64);
    const vertices = groundGeometry.attributes.position.array;
    for (let i = 0; i < vertices.length; i += 3) {
      const x = vertices[i];
      const y = vertices[i + 1];
      // Create wave patterns in the sand
      vertices[i + 2] = Math.sin(x * 0.5) * 0.05 + Math.cos(y * 0.3) * 0.03;
    }
    groundGeometry.attributes.position.needsUpdate = true;
    groundGeometry.computeVertexNormals();

    const groundMaterial = new THREE.MeshStandardMaterial({
      color: 0xE8E8D0,
      roughness: 0.95,
      metalness: 0
    });
    const ground = new THREE.Mesh(groundGeometry, groundMaterial);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -2;
    scene.add(ground);

    // Realistic rocks with varied sizes
    const rockPositions = [
      { x: -3, z: -2, scale: 1.2 },
      { x: 2, z: 3, scale: 0.8 },
      { x: -5, z: 4, scale: 1.5 },
      { x: 4, z: -3, scale: 1.0 },
      { x: 0, z: 0, scale: 0.6 }
    ];

    rockPositions.forEach(pos => {
      const rockGeometry = new THREE.DodecahedronGeometry(0.5 * pos.scale, 1);
      const rockMaterial = new THREE.MeshStandardMaterial({
        color: 0x696969,
        roughness: 0.8,
        metalness: 0.1
      });
      const rock = new THREE.Mesh(rockGeometry, rockMaterial);
      rock.position.set(pos.x, -1.5, pos.z);
      rock.rotation.set(
        Math.random() * Math.PI,
        Math.random() * Math.PI,
        Math.random() * Math.PI
      );
      scene.add(rock);
    });

    // Bamboo stalks
    for (let i = 0; i < 5; i++) {
      const bambooGeometry = new THREE.CylinderGeometry(0.1, 0.12, 5, 8);
      const bambooMaterial = new THREE.MeshStandardMaterial({
        color: 0x6B8E23,
        roughness: 0.7,
        metalness: 0.1
      });
      const bamboo = new THREE.Mesh(bambooGeometry, bambooMaterial);
      bamboo.position.set(
        -8 + i * 2,
        0.5,
        -8
      );
      scene.add(bamboo);
    }

    // Soft, diffused lighting
    const ambientLight = new THREE.AmbientLight(0xF5F5DC, 0.8);
    scene.add(ambientLight);

    const softLight = new THREE.DirectionalLight(0xFFFFE0, 0.5);
    softLight.position.set(5, 10, 5);
    scene.add(softLight);
  };

  const createUnderwaterScene = (scene) => {
    // Underwater gradient sky
    const skyGeometry = new THREE.SphereGeometry(100, 32, 32);
    const skyMaterial = new THREE.ShaderMaterial({
      uniforms: {
        topColor: { value: new THREE.Color(0x001a33) },
        bottomColor: { value: new THREE.Color(0x4A90E2) },
      },
      vertexShader: `
        varying vec3 vWorldPosition;
        void main() {
          vec4 worldPosition = modelMatrix * vec4(position, 1.0);
          vWorldPosition = worldPosition.xyz;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 topColor;
        uniform vec3 bottomColor;
        varying vec3 vWorldPosition;
        void main() {
          float h = normalize(vWorldPosition).y;
          gl_FragColor = vec4(mix(bottomColor, topColor, max(h, 0.0)), 1.0);
        }
      `,
      side: THREE.BackSide
    });
    const sky = new THREE.Mesh(skyGeometry, skyMaterial);
    scene.add(sky);

    // Sandy ocean floor
    const floorGeometry = new THREE.PlaneGeometry(100, 100, 32, 32);
    const floorVertices = floorGeometry.attributes.position.array;
    for (let i = 0; i < floorVertices.length; i += 3) {
      floorVertices[i + 2] = Math.random() * 0.5;
    }
    floorGeometry.attributes.position.needsUpdate = true;
    floorGeometry.computeVertexNormals();

    const floorMaterial = new THREE.MeshStandardMaterial({
      color: 0xC2B280,
      roughness: 0.9,
      metalness: 0.1
    });
    const floor = new THREE.Mesh(floorGeometry, floorMaterial);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -5;
    scene.add(floor);

    // Coral formations
    for (let i = 0; i < 10; i++) {
      const coralGeometry = new THREE.SphereGeometry(0.5 + Math.random() * 0.5, 8, 8);
      const coralMaterial = new THREE.MeshStandardMaterial({
        color: new THREE.Color().setHSL(Math.random(), 0.7, 0.5),
        roughness: 0.7,
        metalness: 0.2
      });
      const coral = new THREE.Mesh(coralGeometry, coralMaterial);
      coral.position.set(
        (Math.random() - 0.5) * 30,
        -4 + Math.random() * 2,
        (Math.random() - 0.5) * 30
      );
      coral.scale.set(1, 1.5 + Math.random(), 1);
      scene.add(coral);
    }

    // Realistic fish with better materials
    for (let i = 0; i < 20; i++) {
      const fishGeometry = new THREE.SphereGeometry(0.3, 8, 8);
      fishGeometry.scale(1.5, 1, 1); // Make it more fish-shaped
      
      const fishMaterial = new THREE.MeshStandardMaterial({
        color: new THREE.Color().setHSL(Math.random(), 0.8, 0.6),
        roughness: 0.3,
        metalness: 0.5,
        emissive: new THREE.Color().setHSL(Math.random(), 0.5, 0.1),
        emissiveIntensity: 0.3
      });
      const fish = new THREE.Mesh(fishGeometry, fishMaterial);
      fish.position.set(
        (Math.random() - 0.5) * 40,
        Math.random() * 8 - 3,
        (Math.random() - 0.5) * 40
      );
      fish.rotation.y = Math.random() * Math.PI * 2;
      scene.add(fish);
    }

    // Underwater fog for depth
    scene.fog = new THREE.FogExp2(0x006994, 0.02);

    // Underwater lighting (filtered sunlight)
    const waterLight = new THREE.DirectionalLight(0x4A90E2, 0.6);
    waterLight.position.set(0, 20, 0);
    scene.add(waterLight);

    const ambientLight = new THREE.AmbientLight(0x006994, 0.5);
    scene.add(ambientLight);

    // Add some point lights for bioluminescence effect
    for (let i = 0; i < 5; i++) {
      const bioLight = new THREE.PointLight(0x00FFFF, 0.5, 10);
      bioLight.position.set(
        (Math.random() - 0.5) * 30,
        Math.random() * 5 - 2,
        (Math.random() - 0.5) * 30
      );
      scene.add(bioLight);
    }
  };

  const animate = () => {
    if (!rendererRef.current || !sceneRef.current || !cameraRef.current) {
      console.warn('❌ Animate called but refs missing:', {
        renderer: !!rendererRef.current,
        scene: !!sceneRef.current,
        camera: !!cameraRef.current
      });
      return;
    }

    animationIdRef.current = requestAnimationFrame(animate);

    // Gentle camera movement
    cameraRef.current.position.x = Math.sin(Date.now() * 0.0001) * 0.5;
    cameraRef.current.position.y = Math.cos(Date.now() * 0.0001) * 0.3;

    rendererRef.current.render(sceneRef.current, cameraRef.current);
  };

  const analyzeEnvironment = () => {
    // Simulate environment analysis
    console.log('Analyzing environment and posture...');
    // In a full implementation, this would use TensorFlow.js and MediaPipe
  };

  const playAmbientSound = (sceneType) => {
    // Stop current sound if playing
    if (currentSoundRef.current) {
      currentSoundRef.current.stop();
      currentSoundRef.current = null;
    }

    // Create audio context if not exists
    if (!audioContextRef.current) {
      audioContextRef.current = new (window.AudioContext || window.webkitAudioContext)();
    }

    const audioContext = audioContextRef.current;

    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();
    const filter = audioContext.createBiquadFilter();

    oscillator.connect(filter);
    filter.connect(gainNode);
    gainNode.connect(audioContext.destination);
    
    // Create different ambient sounds for each scene
    // Configure sound based on scene
    const now = audioContext.currentTime;
    
    switch (sceneType) {
      case 'beach':
        // Pink noise for waves
        const bufferSize = 2 * audioContext.sampleRate;
        const noiseBuffer = audioContext.createBuffer(1, bufferSize, audioContext.sampleRate);
        const output = noiseBuffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
          const white = Math.random() * 2 - 1;
          output[i] = (lastOut + (0.02 * white)) / 1.02;
          lastOut = output[i];
          output[i] *= 3.5; 
        }
        var lastOut = 0;
        
        const noise = audioContext.createBufferSource();
        noise.buffer = noiseBuffer;
        noise.loop = true;
        
        // Lowpass filter for wave sound
        filter.type = 'lowpass';
        filter.frequency.value = 400;
        
        // Modulate volume for wave crashing effect
        const waveGain = audioContext.createGain();
        waveGain.gain.setValueAtTime(0.1, now);
        
        // LFO for waves
        const lfo = audioContext.createOscillator();
        lfo.type = 'sine';
        lfo.frequency.value = 0.1; // 10 seconds per wave
        
        const lfoGain = audioContext.createGain();
        lfoGain.gain.value = 0.3;
        
        lfo.connect(lfoGain);
        lfoGain.connect(waveGain.gain);
        
        noise.connect(filter);
        filter.connect(waveGain);
        waveGain.connect(audioContext.destination);
        
        noise.start();
        lfo.start();
        
        currentSoundRef.current = {
          stop: () => {
            noise.stop();
            lfo.stop();
          }
        };
        break;

      case 'forest':
      case 'zen':
        // Wind noise + birds (simplified)
        const forestOsc = audioContext.createOscillator();
        const forestGain = audioContext.createGain();
        
        forestOsc.type = 'triangle';
        forestOsc.frequency.value = 150;
        forestGain.gain.value = 0.05;
        
        forestOsc.connect(forestGain);
        forestGain.connect(audioContext.destination);
        forestOsc.start();
        
        // Add random chirps
        const chirpInterval = setInterval(() => {
          if (audioContext.state === 'closed') return;
          
          const chirp = audioContext.createOscillator();
          const chirpGain = audioContext.createGain();
          
          chirp.type = 'sine';
          chirp.frequency.setValueAtTime(2000 + Math.random() * 1000, audioContext.currentTime);
          chirp.frequency.exponentialRampToValueAtTime(1000, audioContext.currentTime + 0.1);
          
          chirpGain.gain.setValueAtTime(0.05, audioContext.currentTime);
          chirpGain.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.1);
          
          chirp.connect(chirpGain);
          chirpGain.connect(audioContext.destination);
          
          chirp.start();
          chirp.stop(audioContext.currentTime + 0.2);
        }, 2000 + Math.random() * 3000);
        
        currentSoundRef.current = {
          stop: () => {
            forestOsc.stop();
            clearInterval(chirpInterval);
          }
        };
        break;
        
      case 'mountains':
        // High wind
        const windOsc = audioContext.createOscillator();
        const windGain = audioContext.createGain();
        const windFilter = audioContext.createBiquadFilter();
        
        windOsc.type = 'sawtooth'; // Richer sound for wind
        windOsc.frequency.value = 100;
        
        windFilter.type = 'lowpass';
        windFilter.frequency.value = 200;
        windFilter.Q.value = 1;
        
        windGain.gain.value = 0.05;
        
        windOsc.connect(windFilter);
        windFilter.connect(windGain);
        windGain.connect(audioContext.destination);
        
        windOsc.start();
        
        currentSoundRef.current = { stop: () => windOsc.stop() };
        break;
        
      case 'stars':
      case 'underwater':
        // Ethereal/Drone sound
        const droneOsc1 = audioContext.createOscillator();
        const droneOsc2 = audioContext.createOscillator();
        const droneGain = audioContext.createGain();
        
        droneOsc1.type = 'sine';
        droneOsc1.frequency.value = sceneType === 'stars' ? 220 : 100;
        
        droneOsc2.type = 'sine';
        droneOsc2.frequency.value = sceneType === 'stars' ? 222 : 102; // Slight detune for beating
        
        droneGain.gain.value = 0.1;
        
        droneOsc1.connect(droneGain);
        droneOsc2.connect(droneGain);
        droneGain.connect(audioContext.destination);
        
        droneOsc1.start();
        droneOsc2.start();
        
        currentSoundRef.current = {
          stop: () => {
            droneOsc1.stop();
            droneOsc2.stop();
          }
        };
        break;
        
      default:
        oscillator.type = 'sine';
        oscillator.frequency.value = 440;
        gainNode.gain.value = 0.05;
        oscillator.start();
        currentSoundRef.current = { stop: () => oscillator.stop() };
    }

  };

  const cleanup = () => {
    isMountedRef.current = false;
    if (animationIdRef.current) {
      cancelAnimationFrame(animationIdRef.current);
    }
    if (currentSoundRef.current) {
      currentSoundRef.current.stop();
      currentSoundRef.current = null;
    }
    if (audioContextRef.current) {
      audioContextRef.current.close();
      audioContextRef.current = null;
    }
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject;
      stream.getTracks().forEach(track => track.stop());
    }
    if (rendererRef.current) {
      rendererRef.current.dispose();
    }
  };

  return (
    <div className="ar-mode-container" ref={containerRef}>
      {/* User video - hidden, used for processing */}
      <video
        ref={videoRef}
        className="ar-video-user"
        autoPlay
        playsInline
        muted
        style={{ display: 'none' }}
      />

      {/* 3D Scene background - hidden, drawn to composite */}
      <canvas ref={canvasRef} style={{ display: 'none' }} />
      
      {/* Final Composite Output */}
      <canvas ref={compositeCanvasRef} className="ar-canvas-overlay" />

      {/* AR Controls */}
      <div className="ar-controls">
        <button className="ar-close-btn" onClick={onClose}>
          ✕ Exit AR
        </button>

        {/* Emotion Display */}
        {!isAnalyzing && currentEmotion && (
          <div className="ar-emotion-display">
            <span className="emotion-label">Mood:</span>
            <span className="emotion-value">{currentEmotion}</span>
          </div>
        )}

        {isAnalyzing && (
          <div className="ar-analyzing">
            <div className="analyzing-spinner"></div>
            <p>Analyzing your environment...</p>
          </div>
        )}

        {/* AI Response Overlay */}
        {aiResponse && (
          <div className="ar-response-overlay">
            <p>{aiResponse}</p>
          </div>
        )}

        {!isAnalyzing && (
          <div className="ar-scene-selector">
            <h3>Choose Your Wellness Scene</h3>
            <div className="scene-buttons">
              {Object.keys(scenes).map((key) => (
                <button
                  key={key}
                  className={`scene-btn ${currentScene === key ? 'active' : ''}`}
                  onClick={() => setCurrentScene(key)}
                >
                  <span className="scene-emoji">{scenes[key].emoji}</span>
                  <span className="scene-name">{scenes[key].name}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Voice Controls */}
        <div className="ar-voice-controls">
           <button 
             className={`ar-mic-btn ${isRecording ? 'recording' : ''} ${isProcessing ? 'processing' : ''}`}
             onClick={isRecording ? stopRecording : startRecording}
           >
             {isProcessing ? '⏳' : (isRecording ? '⏹️' : '🎤')}
           </button>
           {isRecording && <span className="ar-status-text">Listening...</span>}
           {isProcessing && <span className="ar-status-text">Thinking...</span>}
        </div>

        {/* Voice Controls */}
        <div className="ar-voice-controls">
           <button 
             className={`ar-mic-btn ${isRecording ? 'recording' : ''} ${isProcessing ? 'processing' : ''}`}
             onClick={isRecording ? stopRecording : startRecording}
           >
             {isProcessing ? '⏳' : (isRecording ? '⏹️' : '🎤')}
           </button>
           {isRecording && <span className="ar-status-text">Listening...</span>}
           {isProcessing && <span className="ar-status-text">Thinking...</span>}
        </div>

        <div className="ar-info">
          <p className="ar-scene-description">
            {scenes[currentScene].description}
          </p>
        </div>
      </div>
    </div>
  );
};

export default ARMode;
