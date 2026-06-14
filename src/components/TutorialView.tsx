import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useTranslation } from 'react-i18next';

interface TutorialViewProps {
  onComplete: () => void;
}

export default function TutorialView({ onComplete }: TutorialViewProps) {
  const { t } = useTranslation();
  const [currentStep, setCurrentStep] = useState(0);

  const steps = [
    {
      title: t('tutorial.step1.title', 'Welcome to Milan'),
      description: t('tutorial.step1.desc', 'Find meaningful connections in the Marwadi community.'),
      icon: 'diversity_3'
    },
    {
      title: t('tutorial.step2.title', 'Like & Reject'),
      description: t('tutorial.step2.desc', 'Swipe right to connect.\nSwipe left to pass.'),
      icon: 'swipe'
    },
    {
      title: t('tutorial.step3.title', 'Priority Interest'),
      description: t('tutorial.step3.desc', 'Use Stars to stand out and appear first.'),
      icon: 'kid_star'
    },
    {
      title: t('tutorial.step4.title', 'It\'s a Match'),
      description: t('tutorial.step4.desc', 'When both users connect, chat unlocks automatically.'),
      icon: 'favorite'
    },
    {
      title: t('tutorial.step5.title', 'Premium Features'),
      description: t('tutorial.step5.desc', 'Boost Profile\nLocation Change\nAI Suggestions\nRewind'),
      icon: 'workspace_premium'
    }
  ];

  const handleNext = () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep(prev => prev + 1);
    } else {
      onComplete();
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-background flex flex-col items-center justify-center p-6 font-sans">
      <div className="w-full max-w-md flex-1 flex flex-col justify-between py-10 relative">
        
        {/* Skip Button */}
        <button 
          onClick={onComplete}
          className="absolute top-4 right-4 text-sm font-semibold text-on-surface-variant hover:text-on-surface transition-colors uppercase tracking-wider"
        >
          {t('common.skip', 'Skip')}
        </button>

        {/* Carousel Content */}
        <div className="flex-1 flex flex-col items-center justify-center text-center">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentStep}
              initial={{ opacity: 0, x: 50 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -50 }}
              transition={{ duration: 0.3, ease: 'easeOut' }}
              className="flex flex-col items-center"
            >
              <div className="w-32 h-32 rounded-full bg-primary/10 flex items-center justify-center mb-8 border-2 border-primary/20">
                <span className="material-symbols-outlined text-[64px] text-primary">
                  {steps[currentStep].icon}
                </span>
              </div>
              
              <h2 className="text-2xl font-black text-on-surface tracking-tight mb-4 whitespace-pre-line">
                {steps[currentStep].title}
              </h2>
              
              <p className="text-base text-on-surface-variant font-medium whitespace-pre-line">
                {steps[currentStep].description}
              </p>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Bottom Controls */}
        <div className="flex flex-col gap-8 w-full mt-8">
          
          {/* Progress Indicators */}
          <div className="flex justify-center gap-2">
            {steps.map((_, idx) => (
              <div 
                key={idx} 
                className={`h-1.5 rounded-full transition-all duration-300 ${idx === currentStep ? 'w-8 bg-primary' : 'w-2 bg-on-surface-variant/30'}`}
              />
            ))}
          </div>

          {/* Next Button */}
          <button 
            onClick={handleNext}
            className="w-full py-4 rounded-xl bg-primary text-white font-bold text-lg shadow-lg shadow-primary/25 active:scale-[0.98] transition-transform"
          >
            {currentStep === steps.length - 1 ? t('common.finish', 'Finish') : t('common.next', 'Next')}
          </button>
        </div>
        
      </div>
    </div>
  );
}
