import { logger } from '../../utils/logger';
import { useState } from "react";
import userService from "../../services/User/user.service";
import { useAuthStore } from "../../services/auth.store";
import { useI18nTranslation } from "../../context/LanguageContext";
import { TutorialSpotlight } from "./TutorialSpotlight";
import { useTutorialStore } from "../../stores/tutorial.store";

interface TutorialProps {
  onComplete: () => void;
  onSkip?: () => void;
}

export const Tutorial = ({ onComplete, onSkip }: TutorialProps) => {
  const [isCompleting, setIsCompleting] = useState(false);
  const { checkAuth } = useAuthStore();
  const { t } = useI18nTranslation();
  const { currentStep, tutorialSteps, nextStep, previousStep } = useTutorialStore();

  const totalSteps = tutorialSteps.length;

  const handleNext = () => {
    if (currentStep < totalSteps - 1) {
      nextStep();
    } else {
      handleComplete();
    }
  };

  const handlePrevious = () => {
    if (currentStep > 0) {
      previousStep();
    }
  };

  const handleComplete = async () => {
    setIsCompleting(true);
    try {
      await userService.completeTutorial();
      await checkAuth();
      onComplete();
    } catch (error) {
      logger.error("Erro ao completar tutorial:", error);
    } finally {
      setIsCompleting(false);
    }
  };

  const handleSkip = async () => {
    if (onSkip) {
      setIsCompleting(true);
      try {
        await userService.completeTutorial();
        await checkAuth();
        onSkip();
      } catch (error) {
        logger.error("Erro ao pular tutorial:", error);
      } finally {
        setIsCompleting(false);
      }
    }
  };

  const currentStepConfig = tutorialSteps[currentStep];
  const currentStepData = t(`tutorial.steps.${currentStepConfig.key}`, { returnObjects: true }) as {
    title: string;
    description: string;
    tips: string[];
  };

  return (
    <TutorialSpotlight
      targetSelector={currentStepConfig.targetSelector}
      tooltipPosition={currentStepConfig.tooltipPosition}
      title={currentStepData.title}
      description={currentStepData.description}
      tips={currentStepData.tips}
      currentStep={currentStep}
      totalSteps={totalSteps}
      onNext={handleNext}
      onPrevious={handlePrevious}
      onSkip={handleSkip}
      onComplete={handleComplete}
      isFirstStep={currentStep === 0}
      isLastStep={currentStep === totalSteps - 1}
      isCompleting={isCompleting}
    />
  );
};