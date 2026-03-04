import { StyleSheet, View } from 'react-native';
import { VideoView, useVideoPlayer } from 'expo-video';
import { useEffect } from 'react';

const videoSource = require('../../assets/paxton-video.mp4');

export function HeroCharacter() {
  const player = useVideoPlayer(videoSource, (player) => {
    player.loop = false;
    player.muted = true;
  });

  useEffect(() => {
    const subscription = player.addListener('playingChange', (newStatus) => {
      if (!newStatus.isPlaying && player.currentTime > 0) {
        // Video has finished playing, keep it paused on last frame
        return;
      }
    });

    // Start playing
    player.play();

    return () => {
      subscription.remove();
      player.release();
    };
  }, [player]);

  return (
    <View style={styles.container}>
      <View style={styles.glassContainer}>
        <VideoView
          player={player}
          style={styles.video}
          contentFit="cover"
          nativeControls={false}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  glassContainer: {
    width: 260,
    height: 260,
    borderRadius: 24,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 5,
  },
  video: {
    width: 240,
    height: 240,
    borderRadius: 20,
  },
});
