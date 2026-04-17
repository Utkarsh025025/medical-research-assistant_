const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema({
  role: String, // 'user' or 'assistant'
  content: String,
});

const chatSchema = new mongoose.Schema({
  sessionId: {
    type: String,
    required: true,
  },
  disease: {
    type: String,
    default: '',
  },
  location: {
    type: String,
    default: '',
  },
  messages: [messageSchema],
}, { timestamps: true });

module.exports = mongoose.model('Chat', chatSchema);