import React, { useState, useEffect } from "react";
import { MainLayout } from "../../components/Layout/MainLayout";
import { useNavigationStore } from "../../stores/navigation.store";
import { useAuthStore } from "../../services/auth.store";
import { GuidedTour } from "../../components/GuidedTour";
import { TutorialLanguageSelector } from "../../components/Tutorial/TutorialLanguageSelector";
import HomeView from "./HomeView";
import TasksView from "../Tasks/TasksView";
import KanbanView from "../Kanban/KanbanView";
import CalendarView from "../Calendar/CalendarView";
import { WorkspaceManagement } from "../../components/WorkspaceManagement/WorkspaceManagement";
import ProfileView from "../Profile/ProfileView";
import SettingsView from "../Settings/SettingsView";

export const Dashboard: React.FC = () => {
  const { currentView, setCurrentView } = useNavigationStore();
  const { user } = useAuthStore();
  const [showLanguageSelector, setShowLanguageSelector] = useState(false);
  const [showTutorial, setShowTutorial] = useState(false);

  useEffect(() => {
    // Mostra o seletor de idioma se o usuário não completou o tutorial ainda
    if (user && user.hasCompletedTutorial === false) {
      setShowLanguageSelector(true);
      // Redireciona para a view home para iniciar o tutorial
      setCurrentView("home");
    }
  }, [user, setCurrentView]);

  const renderCurrentView = () => {
    switch (currentView) {
      case "home":
        return <HomeView />;
      case "tasks":
        return <TasksView />;
      case "kanban":
        return <KanbanView />;
      case "calendar":
        return <CalendarView />;
      case "workspaces":
        return <WorkspaceManagement />;
      case "profile":
        return <ProfileView />;
      case "settings":
        return <SettingsView />;
      default:
        return <HomeView />;
    }
  };

  const handleLanguageSelected = () => {
    setShowLanguageSelector(false);
    setShowTutorial(true);
  };

  const handleTutorialComplete = () => {
    setShowTutorial(false);
  };

  return (
    <>
      <MainLayout>{renderCurrentView()}</MainLayout>
      {showLanguageSelector && (
        <TutorialLanguageSelector onLanguageSelected={handleLanguageSelected} />
      )}
      {showTutorial && (
        <GuidedTour
          onComplete={handleTutorialComplete}
        />
      )}
    </>
  );
};
