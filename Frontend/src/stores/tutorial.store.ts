import { create } from "zustand";

export interface TutorialStep {
  key: string;
  targetSelector?: string;
  tooltipPosition?: "top" | "bottom" | "left" | "right";
}

interface TutorialState {
  isTutorialRunning: boolean;
  currentStep: number;
  tutorialSteps: TutorialStep[];
  startTutorial: () => void;
  stopTutorial: () => void;
  setCurrentStep: (step: number) => void;
  nextStep: () => void;
  previousStep: () => void;
}

export const tutorialSteps: TutorialStep[] = [
  {
    key: "welcome",
    targetSelector: undefined, // Sem destaque, apenas modal central
    tooltipPosition: "bottom"
  },
  {
    key: "dashboard",
    targetSelector: '[data-tutorial="dashboard"]',
    tooltipPosition: "right"
  },
  {
    key: "workspaces",
    targetSelector: '[data-tutorial="workspaces"]',
    tooltipPosition: "right"
  },
  {
    key: "createWorkspace",
    targetSelector: '[data-tutorial="create-workspace-btn"]',
    tooltipPosition: "bottom"
  },
  {
    key: "createTask",
    targetSelector: '[data-tutorial="create-task-btn"]',
    tooltipPosition: "bottom"
  },
  {
    key: "taskStatus",
    targetSelector: '[data-tutorial="task-status"]',
    tooltipPosition: "left"
  },
  {
    key: "invites",
    targetSelector: '[data-tutorial="invites"]',
    tooltipPosition: "left"
  },
  {
    key: "views",
    targetSelector: '[data-tutorial="views"]',
    tooltipPosition: "bottom"
  },
  {
    key: "notifications",
    targetSelector: '[data-tutorial="notifications"]',
    tooltipPosition: "bottom"
  },
  {
    key: "profile",
    targetSelector: '[data-tutorial="profile"]',
    tooltipPosition: "left"
  },
  {
    key: "ready",
    targetSelector: undefined, // Sem destaque, apenas modal central
    tooltipPosition: "bottom"
  }
];

export const useTutorialStore = create<TutorialState>((set, get) => ({
  isTutorialRunning: false,
  currentStep: 0,
  tutorialSteps,
  startTutorial: () => set({ isTutorialRunning: true, currentStep: 0 }),
  stopTutorial: () => set({ isTutorialRunning: false, currentStep: 0 }),
  setCurrentStep: (step: number) => set({ currentStep: step }),
  nextStep: () => {
    const { currentStep, tutorialSteps } = get();
    if (currentStep < tutorialSteps.length - 1) {
      set({ currentStep: currentStep + 1 });
    }
  },
  previousStep: () => {
    const { currentStep } = get();
    if (currentStep > 0) {
      set({ currentStep: currentStep - 1 });
    }
  }
}));
