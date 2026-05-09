import { useState, useEffect } from 'react';
import io from 'socket.io-client';
import { PieChart, Pie, Cell, ResponsiveContainer, XAxis, YAxis, CartesianGrid, Tooltip, LineChart, Line, Area, AreaChart } from 'recharts';
import { motion, AnimatePresence } from 'framer-motion';
import { Settings, BarChart3, TrendingUp, Clock, AlertTriangle, CheckCircle, XCircle, Calendar, Target } from 'lucide-react';
import SettingsComponent from './components/Settings';
import Modal from './components/Modal';
import './App.css';

const socket = io('http://localhost:5000');

interface Session {
  study_time: number;
  distraction_time: number;
  productivity: number;
  timestamp: number;
}

interface AnalysisData {
  total_sessions: number;
  total_study_time: number;
  total_distraction_time: number;
  average_productivity: number;
  best_session: Session | null;
  worst_session: Session | null;
  sessions: Session[];
}

function App() {
  const [status, setStatus] = useState('Idle');
  const [currentWindow, setCurrentWindow] = useState('');
  const [studyTime, setStudyTime] = useState(0);
  const [distractionTime, setDistractionTime] = useState(0);
  const [running, setRunning] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [history, setHistory] = useState<Session[]>([]);
  const [distractionAlert, setDistractionAlert] = useState<string | null>(null);
  const [currentView, setCurrentView] = useState<'dashboard' | 'analysis'>('dashboard');
  const [analysisPeriod, setAnalysisPeriod] = useState<'daily' | 'weekly' | 'monthly' | 'yearly'>('daily');
  const [analysisData, setAnalysisData] = useState<AnalysisData | null>(null);
  const [selectedSessionIndex, setSelectedSessionIndex] = useState<number | null>(null);

  useEffect(() => {
    socket.on('status_update', (data: any) => setStatus(data.status));
    socket.on('window_update', (data: any) => setCurrentWindow(data.window));
    socket.on('time_update', (data: any) => {
      setStudyTime(Number(data.study));
      setDistractionTime(Number(data.distraction));
    });
    socket.on('started', () => setRunning(true));
    socket.on('stopped', (session: any) => {
      setRunning(false);
      setHistory(prev => [...prev, session]);
    });

    fetch('http://localhost:5000/history')
      .then(res => res.json())
      .then(data => setHistory(data));

    return () => {
      socket.off('status_update');
      socket.off('window_update');
      socket.off('time_update');
      socket.off('started');
      socket.off('stopped');
    };
  }, []);

  const startDetection = () => socket.emit('start');
  const stopDetection = () => socket.emit('stop');

  const totalTime = studyTime + distractionTime;
  const productivity = totalTime > 0 ? (studyTime / totalTime * 100).toFixed(1) : '0.0';

  const formatTime = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;

    if (hours > 0) {
      return `${hours}h ${mins}m ${secs}s`;
    }
    if (mins > 0) {
      return `${mins}m ${secs}s`;
    }
    return `${secs}s`;
  };

  const pieData = [
    { name: 'Study', value: studyTime, color: '#10b981' },
    { name: 'Distraction', value: distractionTime, color: '#ef4444' }
  ];

  const barData = history.slice(-7).map((session: Session, index: number) => ({
    session: `Day ${index + 1}`,
    Study: session.study_time,
    Distraction: session.distraction_time,
    Productivity: session.productivity
  }));

  const fetchAnalysis = async (period: string) => {
    try {
      const response = await fetch(`http://localhost:5000/analysis/${period}`);
      const data = await response.json();
      setAnalysisData(data);
    } catch (error) {
      console.error('Failed to fetch analysis:', error);
    }
  };

  useEffect(() => {
    if (currentView === 'analysis') {
      fetchAnalysis(analysisPeriod);
    }
  }, [currentView, analysisPeriod]);

  useEffect(() => {
    if (analysisData?.sessions?.length) {
      setSelectedSessionIndex(analysisData.sessions.length - 1);
    } else {
      setSelectedSessionIndex(null);
    }
  }, [analysisData]);

  const selectedSession = analysisData && selectedSessionIndex !== null ? analysisData.sessions[selectedSessionIndex] : null;

  const getSessionLabel = (session: Session) => {
    const date = new Date(session.timestamp * 1000);
    return `${date.toLocaleDateString()} ${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
  };

  const getSessionAnalysis = (session: Session) => {
    if (!session) return [];
    return [
      { label: 'Study', value: formatTime(session.study_time), color: '#10b981' },
      { label: 'Distraction', value: formatTime(session.distraction_time), color: '#ef4444' },
      { label: 'Productivity', value: `${session.productivity.toFixed(1)}%`, color: '#8b5cf6' }
    ];
  };

  const getStatusIcon = () => {
    switch (status) {
      case 'Studying':
        return <CheckCircle className="w-6 h-6 text-green-500" />;
      case 'Distracted':
        return <AlertTriangle className="w-6 h-6 text-red-500" />;
      default:
        return <Clock className="w-6 h-6 text-gray-400" />;
    }
  };

  const getStatusColor = () => {
    switch (status) {
      case 'Studying':
        return 'text-green-400';
      case 'Distracted':
        return 'text-red-400';
      default:
        return 'text-gray-400';
    }
  };

  return (
    <div className="app-container">
      {/* Navigation */}
      <motion.nav
        className="nav-bar"
        initial={{ y: -100 }}
        animate={{ y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <div className="nav-content">
          <motion.h1
            className="nav-title"
            whileHover={{ scale: 1.05 }}
          >
            <Target className="w-8 h-8 mr-3" />
            FocusTracker Pro
          </motion.h1>
          <div className="nav-buttons">
            <motion.button
              className={`nav-btn ${currentView === 'dashboard' ? 'active' : ''}`}
              onClick={() => setCurrentView('dashboard')}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              <BarChart3 className="w-5 h-5 mr-2" />
              Dashboard
            </motion.button>
            <motion.button
              className={`nav-btn ${currentView === 'analysis' ? 'active' : ''}`}
              onClick={() => setCurrentView('analysis')}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              <TrendingUp className="w-5 h-5 mr-2" />
              Analytics
            </motion.button>
            <motion.button
              className="nav-btn settings-btn"
              onClick={() => setSettingsOpen(true)}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              <Settings className="w-5 h-5" />
            </motion.button>
          </div>
        </div>
      </motion.nav>

      <AnimatePresence mode="wait">
        {currentView === 'dashboard' ? (
          <motion.div
            key="dashboard"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            transition={{ duration: 0.3 }}
            className="main-content"
          >
            {/* Status Header */}
            <motion.div
              className="status-header"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
            >
              <div className="status-indicator">
                {getStatusIcon()}
                <div>
                  <h2 className={`status-text ${getStatusColor()}`}>{status}</h2>
                  <p className="current-app">
                    {currentWindow ? `Active: ${currentWindow}` : 'No active window detected'}
                  </p>
                </div>
              </div>
              <div className={`status-badge ${running ? 'active' : 'inactive'}`}>
                {running ? 'Live Session' : 'Session Paused'}
              </div>
            </motion.div>

            {/* Stats Grid */}
            <motion.div
              className="stats-grid"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
            >
              <motion.div
                className="stat-card study-card"
                whileHover={{ scale: 1.02 }}
                transition={{ type: "spring", stiffness: 300 }}
              >
                <div className="stat-icon">
                  <CheckCircle className="w-8 h-8 text-green-500" />
                </div>
                <div className="stat-content">
                  <h3>{formatTime(studyTime)}</h3>
                  <p>Study Time</p>
                </div>
              </motion.div>

              <motion.div
                className="stat-card distraction-card"
                whileHover={{ scale: 1.02 }}
                transition={{ type: "spring", stiffness: 300 }}
              >
                <div className="stat-icon">
                  <XCircle className="w-8 h-8 text-red-500" />
                </div>
                <div className="stat-content">
                  <h3>{formatTime(distractionTime)}</h3>
                  <p>Distraction Time</p>
                </div>
              </motion.div>

              <motion.div
                className="stat-card productivity-card"
                whileHover={{ scale: 1.02 }}
                transition={{ type: "spring", stiffness: 300 }}
              >
                <div className="stat-icon">
                  <TrendingUp className="w-8 h-8 text-blue-500" />
                </div>
                <div className="stat-content">
                  <h3>{productivity}%</h3>
                  <p>Productivity</p>
                </div>
                <div className="progress-bar">
                  <motion.div
                    className="progress-fill"
                    initial={{ width: 0 }}
                    animate={{ width: `${productivity}%` }}
                    transition={{ duration: 0.8, ease: "easeOut" }}
                  />
                </div>
              </motion.div>
            </motion.div>

            {/* Charts */}
            <motion.div
              className="charts-section"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
            >
              <div className="chart-container">
                <h3>Time Distribution</h3>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={pieData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={100}
                      paddingAngle={4}
                      dataKey="value"
                    >
                      {pieData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value) => formatTime(value as number)} />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="chart-container">
                <h3>Recent Sessions</h3>
                <ResponsiveContainer width="100%" height={300}>
                  <AreaChart data={barData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                    <XAxis dataKey="session" stroke="#9ca3af" />
                    <YAxis stroke="#9ca3af" />
                    <Tooltip formatter={(value) => formatTime(value as number)} />
                    <Area type="monotone" dataKey="Study" stackId="1" stroke="#10b981" fill="#10b981" fillOpacity={0.6} />
                    <Area type="monotone" dataKey="Distraction" stackId="1" stroke="#ef4444" fill="#ef4444" fillOpacity={0.6} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </motion.div>

            {/* Controls */}
            <motion.div
              className="controls-section"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
            >
              <motion.button
                className={`control-btn ${running ? 'stop-btn' : 'start-btn'}`}
                onClick={running ? stopDetection : startDetection}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                {running ? (
                  <>
                    <XCircle className="w-5 h-5 mr-2" />
                    Stop Session
                  </>
                ) : (
                  <>
                    <CheckCircle className="w-5 h-5 mr-2" />
                    Start Session
                  </>
                )}
              </motion.button>
            </motion.div>
          </motion.div>
        ) : (
          <motion.div
            key="analysis"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.3 }}
            className="main-content"
          >
            {/* Analysis Header */}
            <motion.div
              className="analysis-header"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
            >
              <h2>Analytics Dashboard</h2>
              <div className="period-selector">
                {(['daily', 'weekly', 'monthly', 'yearly'] as const).map((period) => (
                  <motion.button
                    key={period}
                    className={`period-btn ${analysisPeriod === period ? 'active' : ''}`}
                    onClick={() => setAnalysisPeriod(period)}
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                  >
                    <Calendar className="w-4 h-4 mr-2" />
                    {period.charAt(0).toUpperCase() + period.slice(1)}
                  </motion.button>
                ))}
              </div>
            </motion.div>

            {analysisData && (
              <motion.div
                className="analysis-content"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
              >
                {/* Summary Cards */}
                <div className="analysis-summary">
                  <motion.div className="summary-card" whileHover={{ scale: 1.02 }}>
                    <div className="summary-icon">
                      <BarChart3 className="w-8 h-8 text-blue-500" />
                    </div>
                    <div className="summary-content">
                      <h4>{analysisData.total_sessions}</h4>
                      <p>Total Sessions</p>
                    </div>
                  </motion.div>

                  <motion.div className="summary-card" whileHover={{ scale: 1.02 }}>
                    <div className="summary-icon">
                      <CheckCircle className="w-8 h-8 text-green-500" />
                    </div>
                    <div className="summary-content">
                      <h4>{formatTime(analysisData.total_study_time)}</h4>
                      <p>Total Study Time</p>
                    </div>
                  </motion.div>

                  <motion.div className="summary-card" whileHover={{ scale: 1.02 }}>
                    <div className="summary-icon">
                      <XCircle className="w-8 h-8 text-red-500" />
                    </div>
                    <div className="summary-content">
                      <h4>{formatTime(analysisData.total_distraction_time)}</h4>
                      <p>Total Distraction Time</p>
                    </div>
                  </motion.div>

                  <motion.div className="summary-card" whileHover={{ scale: 1.02 }}>
                    <div className="summary-icon">
                      <TrendingUp className="w-8 h-8 text-purple-500" />
                    </div>
                    <div className="summary-content">
                      <h4>{analysisData.average_productivity}%</h4>
                      <p>Avg Productivity</p>
                    </div>
                  </motion.div>
                </div>

                {/* Best/Worst Sessions */}
                {(analysisData.best_session || analysisData.worst_session) && (
                  <div className="session-highlights">
                    {analysisData.best_session && (
                      <motion.div
                        className="highlight-card best-session"
                        whileHover={{ scale: 1.02 }}
                      >
                        <div className="highlight-header">
                          <CheckCircle className="w-6 h-6 text-green-500" />
                          <h4>Best Session</h4>
                        </div>
                        <div className="highlight-stats">
                          <p>Productivity: {analysisData.best_session.productivity.toFixed(1)}%</p>
                          <p>Study: {formatTime(analysisData.best_session.study_time)}</p>
                          <p>Distraction: {formatTime(analysisData.best_session.distraction_time)}</p>
                        </div>
                      </motion.div>
                    )}

                    {analysisData.worst_session && (
                      <motion.div
                        className="highlight-card worst-session"
                        whileHover={{ scale: 1.02 }}
                      >
                        <div className="highlight-header">
                          <AlertTriangle className="w-6 h-6 text-red-500" />
                          <h4>Worst Session</h4>
                        </div>
                        <div className="highlight-stats">
                          <p>Productivity: {analysisData.worst_session.productivity.toFixed(1)}%</p>
                          <p>Study: {formatTime(analysisData.worst_session.study_time)}</p>
                          <p>Distraction: {formatTime(analysisData.worst_session.distraction_time)}</p>
                        </div>
                      </motion.div>
                    )}
                  </div>
                )}

                {/* Session Detail Panel */}
                <div className="session-panel">
                  <div className="session-list">
                    <h3>Session History</h3>
                    {analysisData.sessions.length === 0 ? (
                      <p className="empty-text">No sessions found for this period.</p>
                    ) : (
                      analysisData.sessions.map((session, index) => (
                        <motion.button
                          key={`${session.timestamp}-${index}`}
                          className={`session-row ${selectedSessionIndex === index ? 'selected' : ''}`}
                          onClick={() => setSelectedSessionIndex(index)}
                          whileHover={{ scale: 1.01 }}
                          whileTap={{ scale: 0.99 }}
                        >
                          <span>{getSessionLabel(session)}</span>
                          <span>{session.productivity.toFixed(1)}%</span>
                        </motion.button>
                      ))
                    )}
                  </div>

                  <div className="session-detail">
                    <h3>Session Details</h3>
                    {selectedSession ? (
                      <div className="detail-grid">
                        {getSessionAnalysis(selectedSession).map((detail) => (
                          <div key={detail.label} className="detail-card">
                            <p className="detail-label">{detail.label}</p>
                            <p className="detail-value" style={{ color: detail.color }}>{detail.value}</p>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="empty-text">Select a session to view its analysis.</p>
                    )}
                  </div>
                </div>

                {/* Productivity Trend */}
                <div className="trend-chart">
                  <h3>Productivity Trend</h3>
                  <ResponsiveContainer width="100%" height={300}>
                    <LineChart data={analysisData.sessions.slice(-14)}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                      <XAxis
                        dataKey="timestamp"
                        stroke="#9ca3af"
                        tickFormatter={(timestamp) => new Date(timestamp * 1000).toLocaleDateString()}
                      />
                      <YAxis stroke="#9ca3af" domain={[0, 100]} />
                      <Tooltip
                        labelFormatter={(timestamp) => new Date(timestamp * 1000).toLocaleDateString()}
                        formatter={(value) => [`${value}%`, 'Productivity']}
                      />
                      <Line
                        type="monotone"
                        dataKey="productivity"
                        stroke="#8b5cf6"
                        strokeWidth={3}
                        dot={{ fill: '#8b5cf6', strokeWidth: 2, r: 4 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </motion.div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modals */}
      {distractionAlert && (
        <Modal isOpen={true} onClose={() => setDistractionAlert(null)} app={distractionAlert} />
      )}
      {settingsOpen && <SettingsComponent onClose={() => setSettingsOpen(false)} />}
    </div>
  );
}

export default App;