import React from 'react';
import './SpacebarIndicator.css';

const SpacebarIndicator = ({ isRecording }) => {
  return (
    <div className={`spacebar-indicator ${isRecording ? 'recording' : ''}`}>
      <div className="spacebar-icon">
        <svg width="60" height="30" viewBox="0 0 60 30" xmlns="http://www.w3.org/2000/svg">
          <rect
            x="5"
            y="5"
            width="50"
            height="20"
            rx="4"
            fill={isRecording ? '#ffffff' : 'transparent'}
            stroke={isRecording ? '#ffffff' : 'rgba(255, 255, 255, 0.25)'}
            strokeWidth="1"
          />
          <text
            x="30"
            y="19"
            textAnchor="middle"
            fill={isRecording ? '#000000' : 'rgba(255, 255, 255, 0.5)'}
            fontSize="9"
            fontWeight="500"
            fontFamily="'Inter', sans-serif"
            letterSpacing="0.1em"
          >
            SPACE
          </text>
        </svg>
      </div>
      <div className="spacebar-text">
        {isRecording ? (
          <>
            <span className="recording-dot"></span>
            Release to send
          </>
        ) : (
          'Hold space to talk'
        )}
      </div>
    </div>
  );
};

export default SpacebarIndicator;
