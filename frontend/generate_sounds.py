"""
Generate placeholder ambient sound files for AR mode.
These are simple sine wave tones - replace with actual ambient sounds later.
"""
import wave
import math
import struct

def generate_tone(filename, frequency, duration=30, sample_rate=44100):
    """Generate a simple sine wave tone"""
    num_samples = duration * sample_rate
    
    with wave.open(filename, 'w') as wav_file:
        # Set parameters
        wav_file.setnchannels(1)  # Mono
        wav_file.setsampwidth(2)  # 16-bit
        wav_file.setframerate(sample_rate)
        
        # Generate sine wave
        for i in range(num_samples):
            # Create a gentle, low-frequency tone
            value = int(8000 * math.sin(2 * math.pi * frequency * i / sample_rate))
            data = struct.pack('<h', value)
            wav_file.writeframes(data)

# Generate placeholder sounds (very low frequencies for ambient feel)
print("Generating placeholder ambient sounds...")

# Beach - low rumble like waves
generate_tone('public/sounds/beach-waves.wav', 100, 30)
print("✓ beach-waves.wav")

# Forest - mid-range for birds
generate_tone('public/sounds/forest-birds.wav', 200, 30)
print("✓ forest-birds.wav")

# Mountains - wind-like
generate_tone('public/sounds/mountain-wind.wav', 80, 30)
print("✓ mountain-wind.wav")

# Stars - very low ambient
generate_tone('public/sounds/stars-ambience.wav', 60, 30)
print("✓ stars-ambience.wav")

# Zen - calm mid-tone
generate_tone('public/sounds/zen-garden.wav', 150, 30)
print("✓ zen-garden.wav")

# Underwater - low bubbling
generate_tone('public/sounds/underwater.wav', 90, 30)
print("✓ underwater.wav")

print("\nPlaceholder sounds generated!")
print("NOTE: These are simple tones. Replace with actual ambient sounds from:")
print("- freesound.org")
print("- pixabay.com/sound-effects/")
print("- youtube.com/audiolibrary")
