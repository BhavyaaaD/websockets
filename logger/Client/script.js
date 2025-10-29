const chat = document.getElementById('chat');

// Connect to WebSocket server using the correct ws protocol and path
const wsProtocol = window.location.protocol === 'https:' ? 'wss' : 'ws';
const wsUrl = `${wsProtocol}://${window.location.host}/log`;
const ws = new WebSocket(wsUrl);

ws.addEventListener('open', () => {
  appendMessage('Connected to log streaming server');
});

ws.addEventListener('message', (event) => {
  // Support multi-line log updates
  const lines = event.data.split('\n');
  console.log(lines);
  lines.forEach(line => {
    if (line.trim() !== '') appendMessage(line);
  });
});

ws.addEventListener('close', () => {
  appendMessage('Disconnected from server');
});

ws.addEventListener('error', (err) => {
  appendMessage('WebSocket error: ' + (err.message || err));
});

function appendMessage(msg) {
  const p = document.createElement('p');
  p.textContent = msg;
  chat.appendChild(p);
  chat.scrollTop = chat.scrollHeight;
}