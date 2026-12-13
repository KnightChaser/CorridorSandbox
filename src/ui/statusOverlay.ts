export interface StatusOverlay {
  showLoading: (message: string) => void;
  showReady: (message: string) => void;
  showError: (title: string, details: string) => void;
}

export function createStatusOverlay(element: HTMLElement): StatusOverlay {
  const renderContent = (title: string, details: string, isError: boolean): void => {
    element.classList.remove('is-hidden', 'is-error');
    if (isError) {
      element.classList.add('is-error');
    }

    const titleEl = document.createElement('p');
    titleEl.className = 'status-overlay__title';
    titleEl.textContent = title;

    const detailsEl = document.createElement('p');
    detailsEl.className = 'status-overlay__details';
    detailsEl.textContent = details;

    element.replaceChildren(titleEl, detailsEl);
  };

  return {
    showLoading: (message: string) => {
      renderContent('Initializing Corridor Sandbox', message, false);
    },
    showReady: (message: string) => {
      renderContent('Corridor Sandbox Ready', message, false);
    },
    showError: (title: string, details: string) => {
      renderContent(title, details, true);
    },
  };
}
