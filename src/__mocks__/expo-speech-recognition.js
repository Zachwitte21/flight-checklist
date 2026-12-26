const { jest } = require('@jest/globals');

// `emit` plays the part of the phone, so a test can say what the recognizer heard and when.
const listeners = {};

module.exports = {
  ExpoSpeechRecognitionModule: {
    addListener: (name, listener) => {
      listeners[name] = listener;
    },
    emit: (name, event) => listeners[name](event),
    requestMicrophonePermissionsAsync: jest.fn(() => Promise.resolve({ granted: true })),
    supportsOnDeviceRecognition: jest.fn(() => true),
    setCategoryIOS: jest.fn(),
    setAudioSessionActiveIOS: jest.fn(),
    start: jest.fn(),
    abort: jest.fn(),
  },
};
