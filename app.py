from flask import Flask, request, jsonify
from flask_cors import CORS
from flask_socketio import SocketIO, emit
import win32gui
import time
import re
import subprocess
import os
import sys
import win32api
from plyer import notification
import json
from datetime import datetime, timedelta
import requests
from dotenv import load_dotenv

# Load environment variables from .env file
load_dotenv()

app = Flask(__name__)
CORS(app)
socketio = SocketIO(app, cors_allowed_origins='*', async_mode='threading')

study_apps = ['visual studio code', 'pycharm', 'notepad', 'word', 'pdf']
distraction_apps = ['youtube', 'instagram', 'netflix', 'facebook', 'twitter', 'tiktok', 'reddit', 'snapchat', 'whatsapp', 'linkedin', 'pinterest', 'discord', 'twitch', 'x']
ignored_windows = ['program manager', 'task switching', 'windows input experience', 'search']
popup_enabled = True

# Free SMS provider configuration
sms_service = os.getenv('SMS_SERVICE', 'textbelt')
sms_api_url = os.getenv('SMS_API_URL', 'https://textbelt.com/text')
sms_api_key = os.getenv('SMS_API_KEY', 'textbelt')

# Application settings
mobile_number = ''
sms_enabled = False

running = False

study_time = 0
distraction_time = 0
last_status = ''
session_history = []
background_task = None

# Data persistence
DATA_FILE = 'session_data.json'

def load_data():
    global session_history, mobile_number, sms_enabled
    try:
        if os.path.exists(DATA_FILE):
            with open(DATA_FILE, 'r') as f:
                data = json.load(f)
                session_history = data.get('sessions', [])
                mobile_number = data.get('mobile_number', '')
                sms_enabled = data.get('sms_enabled', False)
    except Exception as e:
        print(f"Error loading data: {e}")

def save_data():
    try:
        data = {
            'sessions': session_history,
            'mobile_number': mobile_number,
            'sms_enabled': sms_enabled
        }
        with open(DATA_FILE, 'w') as f:
            json.dump(data, f, indent=2)
    except Exception as e:
        print(f"Error saving data: {e}")

# Load data on startup
load_data()

def send_sms(message):
    """
    Send SMS notification using a free service such as Textbelt.
    Returns tuple: (success: bool, message: str)
    """
    if not sms_enabled:
        return False, "SMS notifications are disabled"

    if not mobile_number:
        return False, "Mobile number not configured"

    if sms_service.lower() != 'textbelt':
        return False, f"Unsupported SMS provider: {sms_service}. Set SMS_SERVICE=textbelt in .env"

    if not sms_api_key:
        return False, "SMS API key not configured. Set SMS_API_KEY in .env"

    payload = {
        'phone': mobile_number,
        'message': message,
        'key': sms_api_key
    }

    try:
        response = requests.post(sms_api_url, data=payload, timeout=10)
        response_data = response.json()

        if response_data.get('success'):
            print(f"✓ SMS sent to {mobile_number}")
            return True, f"SMS sent successfully to {mobile_number}"

        error_message = response_data.get('error', 'SMS service returned an error')
        print(f"✗ SMS failed: {error_message}")
        return False, error_message
    except requests.RequestException as e:
        error_msg = f"SMS request failed: {str(e)}"
        print(f"✗ {error_msg}")
        return False, error_msg


def get_active_window() -> str:
    try:
        title = win32gui.GetWindowText(win32gui.GetForegroundWindow())
    except Exception:
        return ''
    return title.lower().strip()


def matches_window(window_title: str, rules: list[str]) -> bool:
    for rule in rules:
        rule_text = rule.lower().strip()
        if rule_text.startswith('re:'):
            pattern = rule_text[3:]
            if re.search(pattern, window_title, re.IGNORECASE):
                return True
        elif rule_text and rule_text in window_title:
            return True
    return False


def detection_loop() -> None:
    global running, study_time, distraction_time, last_status
    tick = 0
    last_distracted_window = ''

    while running:
        window = get_active_window()
        socketio.emit('window_update', {'window': window})

        status = 'Idle'
        if window and window not in ignored_windows:
            if matches_window(window, distraction_apps):
                distraction_time += 1
                status = 'Distracted'
            elif matches_window(window, study_apps):
                study_time += 1
                status = 'Studying'

        print(f"Current window: {window}, status: {status}")

        if status != last_status:
            last_status = status
            socketio.emit('status_update', {'status': status})
            
        if status == 'Distracted' and popup_enabled:
            if window != last_distracted_window:
                last_distracted_window = window
                print(f"Distraction detected: {window}")
                # Show system popup
                try:
                    win32api.MessageBox(0, f"You are using: {window}", "Distraction Detected", 0)
                except Exception as e:
                    print(f"Failed to show popup: {e}")
                # Send system notification to device
                try:
                    notification.notify(
                        title="⚠️ DISTRACTION DETECTED",
                        message=f"You are using: {window}",
                        timeout=5
                    )
                except Exception as e:
                    print(f"Failed to send notification: {e}")
                # Send SMS if enabled
                if sms_enabled and mobile_number:
                    send_sms(f"⚠️ DISTRACTION DETECTED: You are using {window}. Get back to work!")
        elif status != 'Distracted':
            last_distracted_window = ''

        socketio.emit('time_update', {'study': study_time, 'distraction': distraction_time})
        tick += 1

        time.sleep(1)

    socketio.emit('running_state', {'running': False})


@socketio.on('connect')
def handle_connect():
    emit('status_update', {'status': last_status or 'Idle'})
    emit('time_update', {'study': study_time, 'distraction': distraction_time})
    emit('running_state', {'running': running})


@socketio.on('start')
def handle_start():
    global running, background_task
    if not running:
        running = True
        background_task = socketio.start_background_task(detection_loop)
        emit('started')


@socketio.on('stop')
def handle_stop():
    global running, study_time, distraction_time, last_status
    running = False
    if background_task:
        background_task.join(timeout=2)

    total = study_time + distraction_time
    productivity = (study_time / total * 100) if total > 0 else 0
    session = {
        'study_time': study_time,
        'distraction_time': distraction_time,
        'productivity': productivity,
        'timestamp': time.time()
    }
    session_history.append(session)

    # Save data to file
    save_data()

    # Reset global variables
    study_time = 0
    distraction_time = 0
    last_status = ''
    
    # Emit the session data to clients
    emit('stopped', session)
    emit('running_state', {'running': False})


@app.route('/')
def index():
    return "Distraction Detector Backend is running. Please open the React frontend (usually http://localhost:5173) to use the application."

@app.route('/settings', methods=['GET'])
def get_settings():
    return jsonify({
        'study_apps': study_apps,
        'distraction_apps': distraction_apps,
        'popup_enabled': popup_enabled,
        'mobile_number': mobile_number,
        'sms_enabled': sms_enabled
    })


@app.route('/settings', methods=['POST'])
def update_settings():
    data = request.json or {}
    global study_apps, distraction_apps, popup_enabled, mobile_number, sms_enabled
    if 'study_apps' in data:
        study_apps = [str(item).lower().strip() for item in data['study_apps'] if str(item).strip()]
    if 'distraction_apps' in data:
        distraction_apps = [str(item).lower().strip() for item in data['distraction_apps'] if str(item).strip()]
    if 'popup_enabled' in data:
        popup_enabled = bool(data['popup_enabled'])
    if 'mobile_number' in data:
        mobile_number = str(data['mobile_number']).strip()
    if 'sms_enabled' in data:
        sms_enabled = bool(data['sms_enabled'])
    
    # Save settings
    save_data()
    return jsonify({'success': True})


@app.route('/test-sms', methods=['POST'])
def test_sms():
    """Test SMS functionality with a test message"""
    if not mobile_number:
        return jsonify({
            'success': False,
            'message': 'Mobile number not configured. Please set it in settings.'
        }), 400
    
    success, msg = send_sms("✅ Test SMS from FocusTracker Pro - SMS is working correctly!")
    return jsonify({
        'success': success,
        'message': msg
    }), 200 if success else 500


@app.route('/history')
def get_history():
    return jsonify(session_history)


@app.route('/analysis/<period>')
def get_analysis(period):
    now = datetime.now()
    
    if period == 'daily':
        start_date = now.replace(hour=0, minute=0, second=0, microsecond=0)
    elif period == 'weekly':
        start_date = now - timedelta(days=now.weekday())
        start_date = start_date.replace(hour=0, minute=0, second=0, microsecond=0)
    elif period == 'monthly':
        start_date = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    elif period == 'yearly':
        start_date = now.replace(month=1, day=1, hour=0, minute=0, second=0, microsecond=0)
    else:
        return jsonify({'error': 'Invalid period'}), 400
    
    start_timestamp = start_date.timestamp()
    
    # Filter sessions for the period
    period_sessions = [s for s in session_history if s['timestamp'] >= start_timestamp]
    
    if not period_sessions:
        return jsonify({
            'total_sessions': 0,
            'total_study_time': 0,
            'total_distraction_time': 0,
            'average_productivity': 0,
            'best_session': None,
            'worst_session': None,
            'sessions': []
        })
    
    total_study = sum(s['study_time'] for s in period_sessions)
    total_distraction = sum(s['distraction_time'] for s in period_sessions)
    total_time = total_study + total_distraction
    avg_productivity = sum(s['productivity'] for s in period_sessions) / len(period_sessions)
    
    best_session = max(period_sessions, key=lambda s: s['productivity'])
    worst_session = min(period_sessions, key=lambda s: s['productivity'])
    
    return jsonify({
        'total_sessions': len(period_sessions),
        'total_study_time': total_study,
        'total_distraction_time': total_distraction,
        'average_productivity': round(avg_productivity, 1),
        'best_session': best_session,
        'worst_session': worst_session,
        'sessions': period_sessions
    })


if __name__ == '__main__':
    socketio.run(app, debug=True, host='0.0.0.0')
