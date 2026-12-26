const { jest } = require('@jest/globals');

module.exports = { speak: jest.fn(), stop: jest.fn(() => Promise.resolve()) };
