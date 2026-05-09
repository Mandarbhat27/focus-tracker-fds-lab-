from flask import Flask, request, jsonify
from flask_socketio import SocketIO, emit
import win32gui
import time
import re

app = Flask(__name__)
socketio = SocketIO(app, cors_allowed_origins='*', async_mode='threading')

study_apps = ['visual studio code', 'pycharm', 'notepad', 'word', 'pdf']
distraction_apps = ['youtube', 'instagram', 'netflix', 'facebook', 'twitter', 'tiktok', 'reddit', 'snapchat', 'whatsapp', 'linkedin', 'pinterest', 'discord', 'twitch', 'x']
ignored_windows = ['program manager', 'task switching', 'windows input experience', 'search']
popup_enabled = True

running = False
study_time = 0
distraction_time = 0
last_status = ''
session_history = []
background_task = None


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

    while running:
        window = get_active_window()
        socketio.emit('window_update', {'window': window})

        status = 'Idle'
        if window and window not in ignored_windows:
            if matches_window(window, study_apps):
                study_time += 1
                status = 'Studying'
            elif matches_window(window, distraction_apps):
                distraction_time += 1
                status = 'Distracted'

        if status != last_status:
            last_status = status
            socketio.emit('status_update', {'status': status})
            if status == 'Distracted' and popup_enabled:
                socketio.emit('distraction_alert', {'app': window})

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

    study_time = 0
    distraction_time = 0
    last_status = ''

    emit('stopped', session)


@app.route('/settings', methods=['GET'])
def get_settings():
    return jsonify({
        'study_apps': study_apps,
        'distraction_apps': distraction_apps,
        'popup_enabled': popup_enabled
    })


@app.route('/settings', methods=['POST'])
def update_settings():
    data = request.json or {}
    global study_apps, distraction_apps, popup_enabled
    if 'study_apps' in data:
        study_apps = [str(item).lower().strip() for item in data['study_apps'] if str(item).strip()]
    if 'distraction_apps' in data:
        distraction_apps = [str(item).lower().strip() for item in data['distraction_apps'] if str(item).strip()]
    if 'popup_enabled' in data:
        popup_enabled = bool(data['popup_enabled'])
    return jsonify({'success': True})


@app.route('/history')
def get_history():
    return jsonify(session_history)


if __name__ == '__main__':
    socketio.run(app, debug=True)
