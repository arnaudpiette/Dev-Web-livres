const mongoose = require('mongoose');

const userSchema = mongoose.Schema({
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
  },
  password: {
    type: String,
    required: true,
  },
  demo: {
    type: Boolean,
  },
  demoRestaureLe: {
    type: Date,
  },
});

module.exports = mongoose.model('User', userSchema);
