import React, { useState, useRef } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Dimensions, Animated } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../theme';

interface TutorialViewProps {
  onComplete: () => void;
}

const { width } = Dimensions.get('window');

export default function TutorialView({ onComplete }: TutorialViewProps) {
  const { t } = useTranslation();
  const colors = useTheme();
  const s = React.useMemo(() => useStyles(colors), [colors]);
  const [currentStep, setCurrentStep] = useState(0);

  const fadeAnim = useRef(new Animated.Value(1)).current;

  const steps = [
    {
      title: t('tutorial.step1.title', 'Welcome to Milan'),
      description: t('tutorial.step1.desc', 'Find meaningful connections in the Marwadi community.'),
      icon: 'people'
    },
    {
      title: t('tutorial.step2.title', 'Like & Reject'),
      description: t('tutorial.step2.desc', 'Swipe right to connect.\nSwipe left to pass.'),
      icon: 'swap-horizontal'
    },
    {
      title: t('tutorial.step3.title', 'Priority Interest'),
      description: t('tutorial.step3.desc', 'Use Stars to stand out and appear first.'),
      icon: 'star'
    },
    {
      title: t('tutorial.step4.title', 'It\'s a Match'),
      description: t('tutorial.step4.desc', 'When both users connect, chat unlocks automatically.'),
      icon: 'heart'
    },
    {
      title: t('tutorial.step5.title', 'Premium Features'),
      description: t('tutorial.step5.desc', 'Boost Profile\nLocation Change\nAI Suggestions\nRewind'),
      icon: 'diamond'
    }
  ];

  const handleNext = () => {
    if (currentStep < steps.length - 1) {
      Animated.sequence([
        Animated.timing(fadeAnim, { toValue: 0, duration: 150, useNativeDriver: true }),
      ]).start(() => {
        setCurrentStep(prev => prev + 1);
        Animated.timing(fadeAnim, { toValue: 1, duration: 150, useNativeDriver: true }).start();
      });
    } else {
      onComplete();
    }
  };

  return (
    <View style={s.container}>
      <TouchableOpacity onPress={onComplete} style={s.skipButton}>
        <Text style={s.skipText}>{t('common.skip', 'SKIP')}</Text>
      </TouchableOpacity>

      <Animated.View style={[s.content, { opacity: fadeAnim }]}>
        <View style={s.iconCircle}>
          <Ionicons name={steps[currentStep].icon as any} size={64} color={colors.primary} />
        </View>
        <Text style={s.title}>{steps[currentStep].title}</Text>
        <Text style={s.description}>{steps[currentStep].description}</Text>
      </Animated.View>

      <View style={s.bottomControls}>
        <View style={s.progressContainer}>
          {steps.map((_, idx) => (
            <View 
              key={idx} 
              style={[s.dot, idx === currentStep ? s.activeDot : s.inactiveDot]} 
            />
          ))}
        </View>

        <TouchableOpacity onPress={handleNext} style={s.nextButton}>
          <Text style={s.nextButtonText}>
            {currentStep === steps.length - 1 ? t('common.finish', 'FINISH') : t('common.next', 'NEXT')}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const useStyles = (colors: any) => StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: colors.background,
    justifyContent: 'space-between',
    padding: 24,
    zIndex: 99999,
    elevation: 99999,
  },
  skipButton: {
    position: 'absolute',
    top: 48,
    right: 24,
    padding: 8,
    zIndex: 10,
  },
  skipText: {
    color: colors.onSurfaceVariant,
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 1,
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconCircle: {
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: colors.primaryContainer,
    borderWidth: 2,
    borderColor: 'rgba(255, 126, 95, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 32,
  },
  title: {
    fontSize: 28,
    fontWeight: '900',
    color: colors.onSurface,
    textAlign: 'center',
    marginBottom: 16,
    letterSpacing: -0.5,
  },
  description: {
    fontSize: 16,
    color: colors.onSurfaceVariant,
    textAlign: 'center',
    lineHeight: 24,
    fontWeight: '500',
    paddingHorizontal: 20,
  },
  bottomControls: {
    width: '100%',
    paddingBottom: 32,
  },
  progressContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 32,
    gap: 8,
  },
  dot: {
    height: 6,
    borderRadius: 3,
  },
  activeDot: {
    width: 32,
    backgroundColor: colors.primary,
  },
  inactiveDot: {
    width: 8,
    backgroundColor: colors.surfaceContainerHigh,
  },
  nextButton: {
    backgroundColor: colors.primary,
    paddingVertical: 18,
    borderRadius: 16,
    alignItems: 'center',
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  nextButtonText: {
    color: colors.white,
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 1,
  },
});
