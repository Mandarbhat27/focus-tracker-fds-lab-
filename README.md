# FocusTracker Pro - Distraction Detector

A modern real-time distraction tracking application that helps you monitor your productivity and stay focused. Built with Python Flask + Socket.IO backend and React + TypeScript frontend with real-time WebSocket communication.

## 🎯 Features

- **Live Active Window Detection** - Real-time monitoring of focused applications using `win32gui`
- **Smart Classification** - Automatic study vs. distraction categorization with customizable rules
- **Real-time Dashboard** - Live updates via WebSockets showing current status and productivity metrics
- **Pop-up Alerts** - Windows notifications and in-app animated alerts when distractions are detected
- **Flexible Controls** - Start/Stop session tracking without timer limitations
- **Productivity Analytics** - Session history, productivity percentages, and performance charts
- **Customizable Rules** - Easy configuration of study/distraction applications
- **SMS Notifications** - Optional SMS alerts via free Textbelt integration (requires setup)

## 📋 Prerequisites

- Windows OS (due to `win32gui` dependency)
- Python 3.8 or higher
- Node.js 16 or higher
- npm package manager

## 🚀 Quick Start

### 1. Install Python Dependencies

```bash
python -m pip install -r requirements.txt
```

### 2. Install Frontend Dependencies

```bash
cd frontend
npm install
```

### 3. Run the Application

**Terminal 1 - Start Backend** (from project root):
```bash
python app.py
```
Backend runs on: `http://localhost:5000`

**Terminal 2 - Start Frontend** (from `frontend` folder):
```bash
npm run dev
```
Frontend opens on: `http://localhost:5173`

## 📁 Project Structure

```
.
├── app.py                 # Flask backend with SocketIO
├── requirements.txt       # Python dependencies
├── README.md             # This file
├── session_data.json     # Persisted session history
└── frontend/
    ├── src/
    │   ├── App.tsx       # Main application component
    │   ├── main.tsx      # Entry point
    │   ├── App.css       # Styling
    │   └── components/
    │       ├── Settings.tsx   # Settings panel
    │       └── Modal.tsx      # Distraction alert modal
    ├── package.json      # Frontend dependencies
    ├── vite.config.ts    # Vite configuration
    └── tsconfig.json     # TypeScript configuration
```

## ⚙️ Configuration

### Backend Settings

Edit the study/distraction app lists in `app.py`:
```python
study_apps = ['visual studio code', 'pycharm', 'notepad', 'word', 'pdf']
distraction_apps = ['youtube', 'instagram', 'netflix', 'facebook', 'twitter', 'tiktok', 'reddit', 'snapchat', 'whatsapp', 'linkedin', 'pinterest', 'discord', 'twitch', 'x']
```

### SMS Notifications (Optional)

To enable SMS notifications with the free Textbelt provider:
1. Add the keys to a `.env` file based on `.env.example`
   ```env
   SMS_SERVICE=textbelt
   SMS_API_URL=https://textbelt.com/text
   SMS_API_KEY=textbelt
   ``` 
2. Enable SMS and enter your phone number in the app settings.

- `GET /` - Health check
- `GET /settings` - Retrieve current settings
- `POST /settings` - Update settings
- `GET /history` - Get session history
- `GET /analysis/<period>` - Get analytics (daily/weekly/monthly/yearly)

## 🔌 WebSocket Events

**Client → Server:**
- `start` - Begin tracking session
- `stop` - End tracking session

**Server → Client:**
- `status_update` - Current activity status
- `window_update` - Active window information
- `time_update` - Study/distraction time counters
- `running_state` - Tracking state
- `started` - Session started confirmation
- `stopped` - Session stopped with data

## 📊 Data Storage

Session data is automatically saved to `session_data.json` including:
- Study time and distraction time
- Productivity percentage
- Timestamp of each session

## 🐛 Troubleshooting

**Backend won't start:**
- Ensure Python dependencies are installed: `python -m pip install -r requirements.txt`
- Check if port 5000 is available
- Run with: `python app.py`

**Frontend build errors:**
- Clear node_modules: `rm -rf node_modules && npm install`
- Rebuild: `npm run build`

**WebSocket connection issues:**
- Ensure backend is running on `http://localhost:5000`
- Check browser console for errors
- Clear browser cache and reload

## 📝 License

This project is provided as-is for personal productivity tracking.

## Usage

1. Open the frontend in your browser.
2. Click `Start` to begin live tracking.
3. The dashboard updates instantly when the active window changes.
4. When a distraction is detected, a popup appears inside the UI.
5. Use `Settings` to adjust rules and toggle popup alerts.

## Notes

- This project is Windows-only because it uses `win32gui` for active window detection.
- The backend does not persist sessions between restarts.
- You can add custom app matching rules as substrings or regex patterns using the `re:` prefix.
