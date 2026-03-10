// ---------------------------------------------------------
// WebSocket Communication
// ---------------------------------------------------------
let ws = null;
const connectBtn = document.getElementById('connect-btn');
const ipInput = document.getElementById('robot-ip');
const statusDot = document.getElementById('status-dot');
const statusText = document.getElementById('status-text');
const currentCmdDisplay = document.getElementById('current-cmd');

let lastCommand = "STOP";

function connectWebSocket() {
    const ip = ipInput.value.trim();
    if (!ip) {
        alert("Please enter a valid IP address.");
        return;
    }

    if (ws) {
        ws.close();
    }

    statusText.innerText = "Connecting...";
    statusDot.classList.remove('connected');

    ws = new WebSocket(`ws://${ip}:81`);

    ws.onopen = () => {
        statusText.innerText = "Connected";
        statusDot.classList.add('connected');
        statusText.style.color = "#00ff88";
        sendCommand("STOP");
    };

    ws.onclose = () => {
        statusText.innerText = "Disconnected";
        statusDot.classList.remove('connected');
        statusText.style.color = "var(--text-muted)";
    };

    ws.onerror = (error) => {
        console.error("WebSocket Error:", error);
        statusText.innerText = "Connection Error";
    };
}

connectBtn.addEventListener('click', connectWebSocket);

function sendCommand(cmd) {
    // Prevent spamming the same command repeatedly to save bandwidth
    if (cmd !== "STOP" && cmd === lastCommand) return;

    // Allow STOP to be sent multiple times gracefully or update UI
    lastCommand = cmd;
    currentCmdDisplay.innerText = cmd;

    // Change color based on command
    if (cmd === 'STOP') currentCmdDisplay.style.color = "var(--accent-red)";
    else currentCmdDisplay.style.color = "var(--accent-cyan)";

    if (ws && ws.readyState === WebSocket.OPEN) {
        ws.send(cmd);
    } else {
        console.warn(`Attempted to send "${cmd}" but WebSocket is inactive.`);
    }
}

// ---------------------------------------------------------
// UI Tab Switching
// ---------------------------------------------------------
const tabBtns = document.querySelectorAll('.tab-btn');
const modules = document.querySelectorAll('.module-content');

tabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        // Stop robot when switching modes
        sendCommand("STOP");

        // UI toggles
        tabBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');

        const target = btn.getAttribute('data-tab');
        modules.forEach(m => m.classList.remove('active'));
        document.getElementById(`${target}-module`).classList.add('active');

        // Manage active states for heavy processes
        if (target === 'gesture') {
            startCamera();
        } else {
            stopCamera();
        }

        if (target !== 'voice' && isListening) {
            recognition.stop();
        }
    });
});

// ---------------------------------------------------------
// Joystick Module (Nipple.js)
// ---------------------------------------------------------
const joystickZone = document.getElementById('joystick-zone');
const joystick = nipplejs.create({
    zone: joystickZone,
    mode: 'static',
    position: { left: '50%', top: '50%' },
    color: '#45f3ff',
    size: 150
});

joystick.on('move', (evt, data) => {
    const angle = data.angle.degree;
    const force = data.force;

    if (force < 0.2) {
        sendCommand("STOP");
        return;
    }

    if (angle >= 45 && angle < 135) {
        sendCommand("FORWARD");
    } else if (angle >= 135 && angle < 225) {
        sendCommand("LEFT");
    } else if (angle >= 225 && angle < 315) {
        sendCommand("BACKWARD");
    } else {
        sendCommand("RIGHT");
    }
});

joystick.on('end', () => {
    sendCommand("STOP");
});

// ---------------------------------------------------------
// Voice Module (Web Speech API)
// ---------------------------------------------------------
const micBtn = document.getElementById('mic-btn');
const transcript = document.getElementById('voice-transcript');
let recognition;
let isListening = false;

if ('webkitSpeechRecognition' in window) {
    recognition = new webkitSpeechRecognition();
    recognition.continuous = false; // Changed to false so it resets on its own
    recognition.interimResults = false;
    recognition.lang = 'en-US';

    recognition.onstart = function () {
        isListening = true;
        micBtn.classList.add('listening');
        transcript.innerText = "Listening...";
    };

    recognition.onresult = function (event) {
        const result = event.results[event.results.length - 1][0].transcript.trim().toLowerCase();
        transcript.innerText = `Heard: "${result}"`;

        if (result.includes("forward") || result.includes("go")) {
            sendCommand("FORWARD");
            setTimeout(() => sendCommand("STOP"), 2000); // Stop after 2s for safety
        } else if (result.includes("back") || result.includes("reverse")) {
            sendCommand("BACKWARD");
            setTimeout(() => sendCommand("STOP"), 2000);
        } else if (result.includes("left")) {
            sendCommand("LEFT");
            setTimeout(() => sendCommand("STOP"), 1000);
        } else if (result.includes("right")) {
            sendCommand("RIGHT");
            setTimeout(() => sendCommand("STOP"), 1000);
        } else if (result.includes("stop")) {
            sendCommand("STOP");
        }
    };

    recognition.onerror = function (event) {
        if (event.error === 'no-speech') {
            transcript.innerText = "No speech detected. Try again.";
        } else {
            transcript.innerText = `Error: ${event.error}`;
        }
        micBtn.classList.remove('listening');
        isListening = false;
    };

    recognition.onend = function () {
        micBtn.classList.remove('listening');
        isListening = false;
        transcript.innerText = "Tap mic to start";
    };

    micBtn.addEventListener('click', () => {
        if (isListening) {
            recognition.stop();
        } else {
            recognition.start();
        }
    });
} else {
    transcript.innerText = "Speech Recognition API not supported in this browser.";
}

// ---------------------------------------------------------
// Gesture Module (MediaPipe Hands)
// ---------------------------------------------------------
const videoElement = document.getElementById('webcam_video');
const canvasElement = document.getElementById('output_canvas');
const canvasCtx = canvasElement.getContext('2d');
let camera = null;
let gestureActive = false;
let lastGesture = "";

function startCamera() {
    if (!gestureActive) {
        gestureActive = true;
        videoElement.play().catch(e => console.error("Video play error:", e));
        if (camera) camera.start();
    }
}

function stopCamera() {
    if (gestureActive) {
        gestureActive = false;
        if (camera) camera.stop();
        sendCommand("STOP"); // Safety stop
    }
}

function onResults(results) {
    if (!gestureActive) return;

    // Set canvas dimensions explicitly to a fallback size if video dims are 0 initially
    canvasElement.width = videoElement.videoWidth || 640;
    canvasElement.height = videoElement.videoHeight || 480;

    canvasCtx.save();
    canvasCtx.clearRect(0, 0, canvasElement.width, canvasElement.height);

    // Draw Camera Output ALWAYS
    if (results.image) {
        canvasCtx.drawImage(results.image, 0, 0, canvasElement.width, canvasElement.height);
    }

    if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
        for (const landmarks of results.multiHandLandmarks) {
            // Draw skeleton
            drawConnectors(canvasCtx, landmarks, HAND_CONNECTIONS, { color: '#45f3ff', lineWidth: 4 });
            drawLandmarks(canvasCtx, landmarks, { color: '#b62aff', lineWidth: 2, radius: 4 });

            // Analyze Gesture Control
            // We use Y coordinates. In screen space, Y increases downwards.
            // Tip < Pip means the finger is extended pointing UP.
            const isFingerUp = (tip, pip) => landmarks[tip].y < landmarks[pip].y;

            const indexUp = isFingerUp(8, 6);
            const middleUp = isFingerUp(12, 10);
            const ringUp = isFingerUp(16, 14);
            const pinkyUp = isFingerUp(20, 18);

            let detectedGesture = "STOP";

            if (indexUp && middleUp && ringUp && pinkyUp) {
                detectedGesture = "FORWARD"; // Open hand
            } else if (!indexUp && !middleUp && !ringUp && !pinkyUp) {
                detectedGesture = "STOP"; // Closed fist
            } else if (indexUp && !middleUp && !ringUp && !pinkyUp) {
                detectedGesture = "LEFT"; // Only Index up
            } else if (indexUp && middleUp && !ringUp && !pinkyUp) {
                detectedGesture = "RIGHT"; // Index & Middle up
            }

            // Only send if it changed to avoid flooding
            if (detectedGesture !== lastGesture) {
                lastGesture = detectedGesture;
                sendCommand(detectedGesture);
            }

            // Draw detected command on canvas
            canvasCtx.font = "30px Arial";
            canvasCtx.fillStyle = "#ff3c6e";
            canvasCtx.fillText(detectedGesture, 20, 40);
        }
    } else {
        // No hands detected, stop vehicle for safety
        if (lastGesture !== "STOP") {
            lastGesture = "STOP";
            sendCommand("STOP");
        }
    }
    canvasCtx.restore();
}

const hands = new Hands({
    locateFile: (file) => {
        return `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`;
    }
});

hands.setOptions({
    maxNumHands: 1,
    modelComplexity: 1,
    minDetectionConfidence: 0.7,
    minTrackingConfidence: 0.7
});

hands.onResults(onResults);

camera = new Camera(videoElement, {
    onFrame: async () => {
        if (gestureActive && videoElement.readyState >= 2) {
            await hands.send({ image: videoElement });
        }
    },
    width: 640,
    height: 480
});

// Start the camera automatically if they are on the gesture tab (failsafe)
const activeTabBtn = document.querySelector('.tab-btn.active');
if (activeTabBtn && activeTabBtn.getAttribute('data-tab') === 'gesture') {
    startCamera();
}

// Initially don't start the camera until the gesture tab is opened
