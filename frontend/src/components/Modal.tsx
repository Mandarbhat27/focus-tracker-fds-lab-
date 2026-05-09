import React, { useEffect } from 'react';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  app: string;
}

const Modal: React.FC<ModalProps> = ({ isOpen, onClose, app }) => {
  console.log('Modal render:', isOpen, app);
  useEffect(() => {
    if (!isOpen) return;
    console.log('Setting timer for modal close');
    const timer = window.setTimeout(() => {
      console.log('Closing modal');
      onClose();
    }, 5000);
    return () => window.clearTimeout(timer);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="overlay">
      <div className="modal-card">
        <h2>🚨 You are distracted!</h2>
        <p>Current app: <strong>{app}</strong></p>
        <button className="button button-primary" onClick={onClose}>Back to Work</button>
      </div>
    </div>
  );
};

export default Modal;