const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const defaultPythonBin = path.resolve(__dirname, '..', '..', '.venv', 'Scripts', 'python.exe');
const pythonBin = process.env.PYTHON_BIN || process.env.PYTHON || (fs.existsSync(defaultPythonBin) ? defaultPythonBin : 'python');
const aiPort = process.env.WRENTCHUP_PORT || '5001';
const aiBackendPath = path.resolve(__dirname, '..', '..', 'Wrentchup AI assitance', 'backend.py');

const child = spawn(pythonBin, [aiBackendPath], {
  stdio: 'inherit',
  env: {
    ...process.env,
    PORT: aiPort,
    MODEL_PATH: process.env.MODEL_PATH || path.resolve(__dirname, '..', '..', 'Wrentchup AI assitance', 'chatbot_model'),
  },
  windowsHide: true,
});

child.on('exit', (code) => {
  process.exit(code || 0);
});
