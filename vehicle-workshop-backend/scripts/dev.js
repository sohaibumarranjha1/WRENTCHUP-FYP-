const { spawn } = require('child_process');
const fs = require('fs');
const net = require('net');
const path = require('path');

const nodeBin = process.execPath;
const serverPath = path.resolve(__dirname, '..', 'server.js');
const aiLauncherPath = path.resolve(__dirname, 'start-wrentchup.js');
const defaultPythonBin = path.resolve(__dirname, '..', '..', '.venv', 'Scripts', 'python.exe');
const pythonBin = process.env.PYTHON_BIN || (fs.existsSync(defaultPythonBin) ? defaultPythonBin : undefined);

const isPortOpen = (port) => new Promise((resolve) => {
  const socket = net.createConnection({ host: '127.0.0.1', port });
  socket.setTimeout(1000);
  socket.on('connect', () => {
    socket.end();
    resolve(true);
  });
  socket.on('error', () => resolve(false));
  socket.on('timeout', () => {
    socket.destroy();
    resolve(false);
  });
});

async function main() {
  const children = [];

  const backendPortInUse = await isPortOpen(5000);
  if (backendPortInUse) {
    console.log('Port 5000 is already in use, assuming the backend is already running.');
  } else {
    children.push(spawn(nodeBin, [serverPath], {
      stdio: 'inherit',
      env: process.env,
      windowsHide: true,
    }));
  }

  children.push(spawn(nodeBin, [aiLauncherPath], {
    stdio: 'inherit',
    env: {
      ...process.env,
      ...(pythonBin ? { PYTHON_BIN: pythonBin } : {}),
    },
    windowsHide: true,
  }));

  const shutdown = (code = 0) => {
    for (const child of children) {
      if (!child.killed) {
        child.kill();
      }
    }
    process.exit(code);
  };

  for (const child of children) {
    child.on('exit', (code) => shutdown(code || 0));
  }

  process.on('SIGINT', () => shutdown(0));
  process.on('SIGTERM', () => shutdown(0));
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
