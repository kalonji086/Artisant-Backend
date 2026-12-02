import { useEffect, useState } from 'react';

interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

let deferredInstallPrompt: InstallPromptEvent | null = null;
const promptSubscribers = new Set<(prompt: InstallPromptEvent | null) => void>();

const publishInstallPrompt = (prompt: InstallPromptEvent | null) => {
  deferredInstallPrompt = prompt;
  promptSubscribers.forEach((subscriber) => subscriber(prompt));
};

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (event: Event) => {
    event.preventDefault();
    publishInstallPrompt(event as InstallPromptEvent);
  });
  window.addEventListener('appinstalled', () => publishInstallPrompt(null));
}

export default function PwaInstallButton() {
  const [installPrompt, setInstallPrompt] = useState<InstallPromptEvent | null>(null);
  const [installError, setInstallError] = useState(false);

  useEffect(() => {
    promptSubscribers.add(setInstallPrompt);
    setInstallPrompt(deferredInstallPrompt);
    return () => {
      promptSubscribers.delete(setInstallPrompt);
    };
  }, []);

  const install = async () => {
    if (!installPrompt) return;

    try {
      await installPrompt.prompt();
      await installPrompt.userChoice;
      publishInstallPrompt(null);
    } catch (error) {
      console.error('[admin-pwa] Échec de l’installation:', error);
      publishInstallPrompt(null);
      setInstallError(true);
    }
  };

  if (!installPrompt) {
    return installError ? (
      <span className="text-xs text-rose-700" role="status">
        Installation impossible
      </span>
    ) : null;
  }

  return (
    <button
      type="button"
      onClick={() => void install()}
      className="rounded-full bg-brand px-3 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-brand-dark"
    >
      Installer l’application
    </button>
  );
}
