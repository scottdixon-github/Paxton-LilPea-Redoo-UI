import * as Haptics from 'expo-haptics';
import { useEffect, useRef, useState } from 'react';
import { Animated, PanGestureHandler, PanGestureHandlerGestureEvent, State } from 'react-native-gesture-handler';
import { StyleSheet, View } from 'react-native';

interface GestureNavigationProps {
  children: React.ReactNode;
  onSwipeLeft?: () => void;
  onSwipeRight?: () => void;
  onSwipeUp?: () => void;
  onSwipeDown?: () => void;
  swipeThreshold?: number;
  enabled?: boolean;
}

export function GestureNavigation({
  children,
  onSwipeLeft,
  onSwipeRight,
  onSwipeUp,
  onSwipeDown,
  swipeThreshold = 50,
  enabled = true,
}: GestureNavigationProps) {
  const translateX = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(0)).current;
  const [isDragging, setIsDragging] = useState(false);

  const onGestureEvent = Animated.event(
    [
      {
        nativeEvent: {
          translationX: translateX,
          translationY: translateY,
        },
      },
    ],
    { useNativeDriver: true }
  );

  const onHandlerStateChange = (event: PanGestureHandlerGestureEvent) => {
    const { nativeEvent } = event;
    const { translationX, translationY, state } = nativeEvent;

    if (state === State.ACTIVE) {
      setIsDragging(true);
    } else if (state === State.END) {
      setIsDragging(false);
      
      // Determine swipe direction and trigger callback
      const absX = Math.abs(translationX);
      const absY = Math.abs(translationY);

      if (absX > absY) {
        // Horizontal swipe
        if (absX > swipeThreshold) {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          
          if (translationX > 0 && onSwipeRight) {
            onSwipeRight();
          } else if (translationX < 0 && onSwipeLeft) {
            onSwipeLeft();
          }
        }
      } else {
        // Vertical swipe
        if (absY > swipeThreshold) {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          
          if (translationY > 0 && onSwipeDown) {
            onSwipeDown();
          } else if (translationY < 0 && onSwipeUp) {
            onSwipeUp();
          }
        }
      }

      // Reset animations
      Animated.spring(translateX, {
        toValue: 0,
        useNativeDriver: true,
        tension: 100,
        friction: 8,
      }).start();

      Animated.spring(translateY, {
        toValue: 0,
        useNativeDriver: true,
        tension: 100,
        friction: 8,
      }).start();
    }
  };

  if (!enabled) {
    return <>{children}</>;
  }

  return (
    <PanGestureHandler
      onGestureEvent={onGestureEvent}
      onHandlerStateChange={onHandlerStateChange}
    >
      <Animated.View
        style={[
          styles.container,
          {
            transform: [
              { translateX },
              { translateY },
            ],
            opacity: isDragging ? 0.8 : 1,
          },
        ]}
      >
        {children}
      </Animated.View>
    </PanGestureHandler>
  );
}

interface SwipeCardProps {
  children: React.ReactNode;
  onSwipeLeft?: () => void;
  onSwipeRight?: () => void;
  onSwipeComplete?: (direction: 'left' | 'right') => void;
  threshold?: number;
  disabled?: boolean;
}

export function SwipeCard({
  children,
  onSwipeLeft,
  onSwipeRight,
  onSwipeComplete,
  threshold = 100,
  disabled = false,
}: SwipeCardProps) {
  const translateX = useRef(new Animated.Value(0)).current;
  const rotateY = useRef(new Animated.Value(0)).current;
  const [isSwiping, setIsSwiping] = useState(false);

  const rotateYInterpolate = rotateY.interpolate({
    inputRange: [-threshold, 0, threshold],
    outputRange: [-15, 0, 15],
    extrapolate: 'clamp',
  });

  const opacityInterpolate = translateX.interpolate({
    inputRange: [-threshold * 2, -threshold, threshold, threshold * 2],
    outputRange: [0, 1, 1, 0],
    extrapolate: 'clamp',
  });

  const onGestureEvent = Animated.event(
    [{ nativeEvent: { translationX: translateX } }],
    { useNativeDriver: true }
  );

  const onHandlerStateChange = (event: any) => {
    const { translationX, state } = event.nativeEvent;

    if (state === State.ACTIVE) {
      setIsSwiping(true);
    } else if (state === State.END) {
      setIsSwiping(false);

      if (Math.abs(translationX) > threshold) {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        
        const direction = translationX > 0 ? 'right' : 'left';
        
        // Animate card off screen
        Animated.timing(translateX, {
          toValue: translationX > 0 ? 500 : -500,
          duration: 300,
          useNativeDriver: true,
        }).start(() => {
          if (onSwipeComplete) {
            onSwipeComplete(direction);
          }
          
          // Reset position
          translateX.setValue(0);
          rotateY.setValue(0);
        });

        // Trigger callback
        if (direction === 'right' && onSwipeRight) {
          onSwipeRight();
        } else if (direction === 'left' && onSwipeLeft) {
          onSwipeLeft();
        }
      } else {
        // Snap back to center
        Animated.spring(translateX, {
          toValue: 0,
          useNativeDriver: true,
          tension: 100,
          friction: 8,
        }).start();

        Animated.spring(rotateY, {
          toValue: 0,
          useNativeDriver: true,
          tension: 100,
          friction: 8,
        }).start();
      }
    }
  };

  useEffect(() => {
    // Update rotation based on translation
    const listenerId = translateX.addListener(({ value }) => {
      rotateY.setValue(value / 10);
    });

    return () => {
      translateX.removeListener(listenerId);
    };
  }, []);

  if (disabled) {
    return <>{children}</>;
  }

  return (
    <PanGestureHandler
      onGestureEvent={onGestureEvent}
      onHandlerStateChange={onHandlerStateChange}
    >
      <Animated.View
        style={[
          styles.swipeCard,
          {
            transform: [
              { translateX },
              { rotateY: rotateYInterpolate },
            ],
            opacity: opacityInterpolate,
          },
        ]}
      >
        {children}
      </Animated.View>
    </PanGestureHandler>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  swipeCard: {
    flex: 1,
  },
});
