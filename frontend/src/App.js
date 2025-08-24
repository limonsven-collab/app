import React, { useState, useEffect } from 'react';
import './App.css';
import axios from 'axios';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

// Generate unique device ID
const getDeviceId = () => {
  let deviceId = localStorage.getItem('deviceId');
  if (!deviceId) {
    deviceId = 'device-' + Math.random().toString(36).substr(2, 9) + '-' + Date.now();
    localStorage.setItem('deviceId', deviceId);
  }
  return deviceId;
};

// Format duration for display
const formatDuration = (duration) => {
  if (duration.years > 0) return `${duration.years} ${duration.years === 1 ? 'рік' : duration.years < 5 ? 'роки' : 'років'}`;
  if (duration.months > 0) return `${duration.months} ${duration.months === 1 ? 'місяць' : duration.months < 5 ? 'місяці' : 'місяців'}`;
  if (duration.weeks > 0) return `${duration.weeks} ${duration.weeks === 1 ? 'тиждень' : duration.weeks < 5 ? 'тижні' : 'тижнів'}`;
  if (duration.days > 0) return `${duration.days} ${duration.days === 1 ? 'день' : duration.days < 5 ? 'дні' : 'днів'}`;
  if (duration.hours > 0) return `${duration.hours} ${duration.hours === 1 ? 'година' : duration.hours < 5 ? 'години' : 'годин'}`;
  return `${duration.minutes} ${duration.minutes === 1 ? 'хвилина' : duration.minutes < 5 ? 'хвилини' : 'хвилин'}`;
};

// Onboarding Component
const OnboardingScreen = ({ onComplete }) => {
  const [currentStep, setCurrentStep] = useState(0);
  const [quitDate, setQuitDate] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const benefits = [
    {
      icon: "🫁",
      title: "Здорові легені",
      description: "Через 20 хвилин нормалізується серцебиття та тиск. Через 12 годин рівень чадного газу в крові падає до норми."
    },
    {
      icon: "💰",
      title: "Економія коштів",
      description: "Середній курець витрачає понад 30,000 грн на рік на сигарети. Уявіть, що можна купити за ці гроші!"
    },
    {
      icon: "❤️",
      title: "Здорове серце",
      description: "Вже через рік ризик серцевих захворювань знижується вдвічі. Через 5 років - до рівня некурця."
    },
    {
      icon: "🌟",
      title: "Краса та молодість",
      description: "Покращується колір шкіри, зникають зморшки, зуби стають білішими, волосся - здоровішим."
    }
  ];

  const handleSetQuitDate = async () => {
    if (!quitDate) return;
    
    setIsLoading(true);
    try {
      const deviceId = getDeviceId();
      await axios.post(`${API}/quit-date`, {
        device_id: deviceId,
        quit_date: new Date(quitDate).toISOString()
      });
      
      localStorage.setItem('hasCompletedOnboarding', 'true');
      onComplete();
    } catch (error) {
      console.error('Error setting quit date:', error);
      alert('Помилка при збереженні дати. Спробуйте ще раз.');
    } finally {
      setIsLoading(false);
    }
  };

  const nextStep = () => {
    if (currentStep < benefits.length) {
      setCurrentStep(currentStep + 1);
    }
  };

  const prevStep = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  if (currentStep < benefits.length) {
    const benefit = benefits[currentStep];
    return (
      <div className="onboarding-screen">
        <div className="onboarding-header">
          <h1>🚭 Життя без сигарет</h1>
          <div className="progress-dots">
            {benefits.map((_, index) => (
              <span 
                key={index} 
                className={`dot ${index === currentStep ? 'active' : ''} ${index < currentStep ? 'completed' : ''}`}
              ></span>
            ))}
          </div>
        </div>

        <div className="benefit-card">
          <div className="benefit-icon">{benefit.icon}</div>
          <h2>{benefit.title}</h2>
          <p>{benefit.description}</p>
        </div>

        <div className="onboarding-buttons">
          {currentStep > 0 && (
            <button className="btn-secondary" onClick={prevStep}>
              ← Назад
            </button>
          )}
          <button className="btn-primary" onClick={nextStep}>
            {currentStep === benefits.length - 1 ? 'Почати' : 'Далі'} →
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="onboarding-screen">
      <div className="onboarding-header">
        <h1>🚭 Життя без сигарет</h1>
        <h2>Коли ви кинули курити?</h2>
      </div>

      <div className="date-input-container">
        <label htmlFor="quit-date">Оберіть дату та час:</label>
        <input
          type="datetime-local"
          id="quit-date"
          value={quitDate}
          onChange={(e) => setQuitDate(e.target.value)}
          max={new Date().toISOString().slice(0, 16)}
          className="date-input"
        />
      </div>

      <div className="onboarding-buttons">
        <button className="btn-secondary" onClick={prevStep}>
          ← Назад
        </button>
        <button 
          className="btn-primary" 
          onClick={handleSetQuitDate}
          disabled={!quitDate || isLoading}
        >
          {isLoading ? 'Збереження...' : 'Розпочати подорож 🌟'}
        </button>
      </div>
    </div>
  );
};

// Main App Component
const MainApp = () => {
  const [progress, setProgress] = useState(null);
  const [motivationalMessage, setMotivationalMessage] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [lastMessageTime, setLastMessageTime] = useState(null);

  const deviceId = getDeviceId();

  // Load progress
  const loadProgress = async () => {
    try {
      const response = await axios.get(`${API}/progress/${deviceId}`);
      setProgress(response.data);
    } catch (error) {
      console.error('Error loading progress:', error);
    }
  };

  // Load motivational message
  const loadMotivationalMessage = async () => {
    try {
      const response = await axios.post(`${API}/motivational-message`, {
        device_id: deviceId
      });
      setMotivationalMessage(response.data);
      setLastMessageTime(Date.now());
      localStorage.setItem('lastMessageTime', Date.now().toString());
    } catch (error) {
      console.error('Error loading motivational message:', error);
    }
  };

  // Check if it's time for a new message (every 30 minutes)
  const checkForNewMessage = () => {
    const lastTime = localStorage.getItem('lastMessageTime');
    if (!lastTime || Date.now() - parseInt(lastTime) > 30 * 60 * 1000) {
      loadMotivationalMessage();
    }
  };

  // Setup notifications (for mobile devices)
  const setupNotifications = () => {
    if ('Notification' in window && 'serviceWorker' in navigator) {
      Notification.requestPermission().then(permission => {
        if (permission === 'granted') {
          // Setup periodic notifications
          setInterval(() => {
            if (document.hidden) { // Only when app is in background
              new Notification('🚭 Час для мотивації!', {
                body: 'Відкрийте додаток для нової мотиваційної фрази',
                icon: '🚭',
                tag: 'motivation-reminder'
              });
            }
          }, 30 * 60 * 1000); // Every 30 minutes
        }
      });
    }
  };

  useEffect(() => {
    const initializeApp = async () => {
      setIsLoading(true);
      await loadProgress();
      checkForNewMessage();
      setupNotifications();
      setIsLoading(false);
    };

    initializeApp();

    // Update progress every minute
    const progressInterval = setInterval(loadProgress, 60 * 1000);
    
    // Check for new message every 30 minutes
    const messageInterval = setInterval(checkForNewMessage, 30 * 60 * 1000);

    return () => {
      clearInterval(progressInterval);
      clearInterval(messageInterval);
    };
  }, []);

  const getNewMessage = () => {
    loadMotivationalMessage();
  };

  if (isLoading) {
    return (
      <div className="loading-screen">
        <div className="loading-spinner"></div>
        <p>Завантаження...</p>
      </div>
    );
  }

  if (!progress) {
    return (
      <div className="error-screen">
        <h2>❌ Помилка</h2>
        <p>Не вдалося завантажити дані. Спробуйте перезавантажити сторінку.</p>
        <button className="btn-primary" onClick={() => window.location.reload()}>
          Перезавантажити
        </button>
      </div>
    );
  }

  return (
    <div className="main-app">
      {/* Header */}
      <header className="app-header">
        <h1>🚭 Життя без сигарет</h1>
        <div className="progress-summary">
          Ви не курите вже <strong>{formatDuration(progress.smoke_free_duration)}</strong>
        </div>
      </header>

      {/* Progress Cards */}
      <div className="progress-cards">
        <div className="progress-card primary">
          <div className="progress-icon">⏰</div>
          <div className="progress-content">
            <h3>Час без сигарет</h3>
            <div className="progress-value">
              {formatDuration(progress.smoke_free_duration)}
            </div>
          </div>
        </div>

        <div className="progress-card">
          <div className="progress-icon">📅</div>
          <div className="progress-content">
            <h3>Загальний час</h3>
            <div className="progress-value">
              {Math.floor(progress.total_minutes / (60 * 24))} днів {Math.floor((progress.total_minutes % (60 * 24)) / 60)} год
            </div>
          </div>
        </div>

        <div className="progress-card">
          <div className="progress-icon">💰</div>
          <div className="progress-content">
            <h3>Заощаджено</h3>
            <div className="progress-value">
              ≈ {Math.floor(progress.total_minutes * 0.5)} грн
            </div>
          </div>
        </div>
      </div>

      {/* Motivational Message */}
      {motivationalMessage && (
        <div className="message-section">
          <div className="message-header">
            <h3>💬 {motivationalMessage.instruction}</h3>
            <span className="message-category">{motivationalMessage.category}</span>
          </div>
          
          <div className="message-card">
            <div className="message-text">
              "{motivationalMessage.message}"
            </div>
            <div className="message-actions">
              <button className="btn-message-action" onClick={getNewMessage}>
                🔄 Нова фраза
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Health Benefits */}
      <div className="benefits-section">
        <h3>🌟 Ваші досягнення</h3>
        <div className="benefits-grid">
          <div className="benefit-item">
            <span className="benefit-icon">🫁</span>
            <div>
              <strong>Легені</strong>
              <small>Очищаються щодня</small>
            </div>
          </div>
          <div className="benefit-item">
            <span className="benefit-icon">❤️</span>
            <div>
              <strong>Серце</strong>
              <small>Працює краще</small>
            </div>
          </div>
          <div className="benefit-item">
            <span className="benefit-icon">🌿</span>
            <div>
              <strong>Дихання</strong>
              <small>Стало легшим</small>
            </div>
          </div>
          <div className="benefit-item">
            <span className="benefit-icon">✨</span>
            <div>
              <strong>Шкіра</strong>
              <small>Виглядає краще</small>
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="app-footer">
        <p>💪 Ви на правильному шляху!</p>
        <small>Кожна хвилина без сигарет - це крок до здоров'я</small>
      </footer>
    </div>
  );
};

// Root App Component
function App() {
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const hasCompletedOnboarding = localStorage.getItem('hasCompletedOnboarding');
    
    if (!hasCompletedOnboarding) {
      setShowOnboarding(true);
    }
    
    setIsLoading(false);
  }, []);

  const completeOnboarding = () => {
    setShowOnboarding(false);
  };

  if (isLoading) {
    return (
      <div className="loading-screen">
        <div className="loading-spinner"></div>
        <p>Завантаження...</p>
      </div>
    );
  }

  return (
    <div className="App">
      {showOnboarding ? (
        <OnboardingScreen onComplete={completeOnboarding} />
      ) : (
        <MainApp />
      )}
    </div>
  );
}

export default App;