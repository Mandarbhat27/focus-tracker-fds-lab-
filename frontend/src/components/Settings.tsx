import React, { useState, useEffect } from 'react';

interface SettingsProps {
  onClose: () => void;
}

const Settings: React.FC<SettingsProps> = ({ onClose }) => {
  const [studyApps, setStudyApps] = useState<string[]>([]);
  const [distractionApps, setDistractionApps] = useState<string[]>([]);
  const [popupEnabled, setPopupEnabled] = useState<boolean>(true);
  const [mobileNumber, setMobileNumber] = useState<string>('');
  const [smsEnabled, setSmsEnabled] = useState<boolean>(false);
  const [newStudyApp, setNewStudyApp] = useState('');
  const [newDistractionApp, setNewDistractionApp] = useState('');
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    fetch('http://localhost:5000/settings')
      .then(res => {
        if (!res.ok) throw new Error('Failed to load settings');
        return res.json();
      })
      .then(data => {
        setStudyApps(data.study_apps || []);
        setDistractionApps(data.distraction_apps || []);
        setPopupEnabled(data.popup_enabled !== false);
        setMobileNumber(data.mobile_number || '');
        setSmsEnabled(data.sms_enabled || false);
      })
      .catch(error => {
        console.error('Error loading settings:', error);
        setMessage({ type: 'error', text: 'Failed to load settings' });
      });
  }, []);

  const saveSettings = async () => {
    setIsSaving(true);
    setMessage(null);
    try {
      const response = await fetch('http://localhost:5000/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          study_apps: studyApps,
          distraction_apps: distractionApps,
          popup_enabled: popupEnabled,
          mobile_number: mobileNumber,
          sms_enabled: smsEnabled
        })
      });
      
      if (!response.ok) {
        throw new Error('Failed to save settings');
      }
      
      setMessage({ type: 'success', text: 'Settings saved successfully!' });
      setTimeout(() => onClose(), 1500);
    } catch (error) {
      console.error('Error saving settings:', error);
      setMessage({ type: 'error', text: 'Failed to save settings. Please try again.' });
    } finally {
      setIsSaving(false);
    }
  };

  const addStudyApp = () => {
    if (newStudyApp.trim()) {
      setStudyApps([...studyApps, newStudyApp.toLowerCase().trim()]);
      setNewStudyApp('');
    }
  };

  const removeStudyApp = (app: string) => {
    setStudyApps(studyApps.filter(a => a !== app));
  };

  const addDistractionApp = () => {
    if (newDistractionApp.trim()) {
      setDistractionApps([...distractionApps, newDistractionApp.toLowerCase().trim()]);
      setNewDistractionApp('');
    }
  };

  const removeDistractionApp = (app: string) => {
    setDistractionApps(distractionApps.filter(a => a !== app));
  };

  return (
    <div className="overlay">
      <div className="settings-panel">
        <h2>Settings</h2>

        <div className="mb-6">
          <label>Study app rules</label>
          <div className="field-row">
            <input type="text" value={newStudyApp} onChange={e => setNewStudyApp(e.target.value)} placeholder="eg. visual studio code" />
            <button className="button button-success" type="button" onClick={addStudyApp}>Add</button>
          </div>
          <ul className="tag-list">
            {studyApps.map(app => (
              <li key={app} className="tag-item">
                <span>{app}</span>
                <button type="button" onClick={() => removeStudyApp(app)}>Remove</button>
              </li>
            ))}
          </ul>
        </div>

        <div className="mb-6">
          <label>Distraction app rules</label>
          <div className="field-row">
            <input type="text" value={newDistractionApp} onChange={e => setNewDistractionApp(e.target.value)} placeholder="eg. youtube" />
            <button className="button button-danger" type="button" onClick={addDistractionApp}>Add</button>
          </div>
          <ul className="tag-list">
            {distractionApps.map(app => (
              <li key={app} className="tag-item">
                <span>{app}</span>
                <button type="button" onClick={() => removeDistractionApp(app)}>Remove</button>
              </li>
            ))}
          </ul>
        </div>

        <div className="mb-6">
          <label style={{ display: 'flex', alignItems: 'center', cursor: 'pointer', margin: 0 }}>
            <input
              type="checkbox"
              checked={popupEnabled}
              onChange={e => setPopupEnabled(e.target.checked)}
              style={{ width: 'auto', marginRight: '0.75rem', transform: 'scale(1.2)' }}
            />
            Enable Windows popups and in-app alerts
          </label>
        </div>

        <div className="mb-6">
          <label>Mobile Number (for SMS notifications)</label>
          <input
            type="text"
            value={mobileNumber}
            onChange={e => setMobileNumber(e.target.value)}
            placeholder="+1234567890"
            style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', border: '1px solid #374151', background: '#1f2937', color: 'white' }}
          />
          <p style={{ fontSize: '0.875rem', color: '#9ca3af', marginTop: '0.5rem' }}>
            Enter your mobile number with country code (e.g., +1 for US)
          </p>
        </div>

        <div className="mb-6">
          <label style={{ display: 'flex', alignItems: 'center', cursor: 'pointer', margin: 0 }}>
            <input
              type="checkbox"
              checked={smsEnabled}
              onChange={e => setSmsEnabled(e.target.checked)}
              style={{ width: 'auto', marginRight: '0.75rem', transform: 'scale(1.2)' }}
            />
            Enable SMS notifications when distracted
          </label>
          <p style={{ fontSize: '0.875rem', color: '#9ca3af', marginTop: '0.5rem' }}>
            Requires Twilio setup in backend
          </p>
        </div>

        {message && (
          <div style={{
            padding: '0.75rem',
            marginBottom: '1rem',
            borderRadius: '8px',
            backgroundColor: message.type === 'success' ? '#065f46' : '#7f1d1d',
            color: message.type === 'success' ? '#d1fae5' : '#fee2e2',
            border: `1px solid ${message.type === 'success' ? '#10b981' : '#ef4444'}`
          }}>
            {message.text}
          </div>
        )}

        <div className="action-row">
          <button className="button button-secondary" type="button" onClick={onClose} disabled={isSaving}>
            Cancel
          </button>
          <button
            className="button button-primary"
            type="button"
            onClick={saveSettings}
            disabled={isSaving}
            style={{ opacity: isSaving ? 0.6 : 1, cursor: isSaving ? 'not-allowed' : 'pointer' }}
          >
            {isSaving ? 'Saving...' : 'Save'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default Settings;