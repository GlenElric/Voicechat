import React from 'react';
import './CuteAvatar.css';

const CuteAvatar = ({ emotion = 'neutral', state = 'idle' }) => {
  // Determine eye state based on avatar state
  const getEyeState = () => {
    switch (state) {
      case 'listening':
        return 'wide';
      case 'thinking':
        return 'looking-up';
      case 'speaking':
        return 'happy';
      default:
        return 'normal';
    }
  };

  const eyeState = getEyeState();

  return (
    <div className={`cute-avatar ${state}`}>
      <svg
        width="200"
        height="200"
        viewBox="0 0 200 200"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Glow effect */}
        <defs>
          <filter id="glow">
            <feGaussianBlur stdDeviation="3" result="coloredBlur" />
            <feMerge>
              <feMergeNode in="coloredBlur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <radialGradient id="avatarGradient">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#cccccc" stopOpacity="0.8" />
          </radialGradient>
        </defs>

        {/* Main blob body */}
        <ellipse
          cx="100"
          cy="110"
          rx="70"
          ry="75"
          fill="url(#avatarGradient)"
          filter="url(#glow)"
          className="avatar-body"
        />

        {/* Eyes */}
        {eyeState === 'wide' ? (
          <>
            {/* Wide eyes (listening) */}
            <circle cx="75" cy="95" r="12" fill="#111111" className="eye left-eye" />
            <circle cx="125" cy="95" r="12" fill="#111111" className="eye right-eye" />
            <circle cx="78" cy="92" r="5" fill="white" className="eye-shine" />
            <circle cx="128" cy="92" r="5" fill="white" className="eye-shine" />
          </>
        ) : eyeState === 'looking-up' ? (
          <>
            {/* Looking up (thinking) */}
            <circle cx="75" cy="85" r="10" fill="#111111" className="eye left-eye" />
            <circle cx="125" cy="85" r="10" fill="#111111" className="eye right-eye" />
            <circle cx="77" cy="82" r="4" fill="white" className="eye-shine" />
            <circle cx="127" cy="82" r="4" fill="white" className="eye-shine" />
          </>
        ) : eyeState === 'happy' ? (
          <>
            {/* Happy eyes (speaking/happy) */}
            <path
              d="M 65 95 Q 75 85 85 95"
              stroke="#111111"
              strokeWidth="4"
              fill="none"
              strokeLinecap="round"
              className="eye left-eye"
            />
            <path
              d="M 115 95 Q 125 85 135 95"
              stroke="#111111"
              strokeWidth="4"
              fill="none"
              strokeLinecap="round"
              className="eye right-eye"
            />
          </>
        ) : (
          <>
            {/* Normal eyes */}
            <circle cx="75" cy="95" r="10" fill="#111111" className="eye left-eye" />
            <circle cx="125" cy="95" r="10" fill="#111111" className="eye right-eye" />
            <circle cx="77" cy="92" r="4" fill="white" className="eye-shine" />
            <circle cx="127" cy="92" r="4" fill="white" className="eye-shine" />
          </>
        )}

        {/* Mouth */}
        {state === 'speaking' ? (
          <ellipse
            cx="100"
            cy="125"
            rx="15"
            ry="12"
            fill="#111111"
            opacity="0.25"
            className="mouth speaking"
          />
        ) : emotion === 'sad' ? (
          <path
            d="M 75 130 Q 100 120 125 130"
            stroke="#111111"
            strokeWidth="3"
            fill="none"
            strokeLinecap="round"
            className="mouth"
          />
        ) : (
          <path
            d="M 75 120 Q 100 135 125 120"
            stroke="#111111"
            strokeWidth="3"
            fill="none"
            strokeLinecap="round"
            className="mouth"
          />
        )}
      </svg>

      {/* State indicator text */}
      <div className="avatar-state-text">
        {state === 'listening' && 'Listening...'}
        {state === 'thinking' && 'Thinking...'}
        {state === 'speaking' && 'Speaking...'}
        {state === 'idle' && 'Ready'}
      </div>
    </div>
  );
};

export default CuteAvatar;
