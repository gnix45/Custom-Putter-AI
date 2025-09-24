// Tools drawer
const tools = document.getElementById('tools');
const btnTools = document.getElementById('btn-tools');
const btnCloseTools = document.getElementById('btn-close-tools');
if (btnTools) btnTools.addEventListener('click', () => tools.classList.toggle('hidden'));
if (btnCloseTools) btnCloseTools.addEventListener('click', () => tools.classList.add('hidden'));

// Puter auth/connect
const btnAuth = document.getElementById('btn-auth');
const authStatus = document.getElementById('auth-status');
let isConnected = false;

async function ensurePuter() {
  if (!window.Puter) throw new Error('Puter library not loaded');
  return window.Puter;
}

btnAuth.addEventListener('click', async () => {
  try {
    const Puter = await ensurePuter();
    // Try lightweight auth first
    if (Puter?.auth?.request) {
      await Puter.auth.request({ scopes: ['ai:*'] }).catch(() => {});
    }
    // If not connected, try interactive sign-in (popup preferred)
    let connected = false;
    try {
      if (Puter?.auth?.getUser) {
        const user = await Puter.auth.getUser();
        connected = !!user;
      }
    } catch {}
    if (!connected && Puter?.auth?.signIn) {
      await Puter.auth.signIn({ preferPopup: true }).catch(async () => {
        // fallback to redirect if popup blocked
        if (Puter?.auth?.signIn) await Puter.auth.signIn({ preferPopup: false });
      });
    }
    isConnected = true;
    authStatus.textContent = 'Connected';
    toast('Connected to Puter');
  } catch (err) {
    console.error(err);
    authStatus.textContent = 'Failed to connect';
    toast('Connection failed', true);
  }
});

// Chat
const chatForm = document.getElementById('chat-form');
const chatText = document.getElementById('chat-text');
const chatModel = document.getElementById('chat-model');
const chatLog = document.getElementById('chat-log');

function addMsg(role, text) {
  const div = document.createElement('div');
  div.className = `chat-msg ${role}`;
  div.textContent = text;
  chatLog.appendChild(div);
  chatLog.scrollTop = chatLog.scrollHeight;
}

chatForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const content = chatText.value.trim();
  if (!content) return;
  addMsg('user', content);
  chatText.value = '';
  try {
    const Puter = await ensurePuter();
    const model = chatModel.value;
    // Streaming response (if supported)
    const stream = await Puter.ai.chat.completions.create({
      messages: [{ role: 'user', content }],
      model,
      stream: true
    });
    let assistantMsg = '';
    addMsg('assistant', '');
    const holder = chatLog.lastElementChild;
    for await (const chunk of stream) {
      const delta = chunk?.choices?.[0]?.delta?.content || '';
      assistantMsg += delta;
      holder.textContent = assistantMsg;
    }
  } catch (err) {
    console.error(err);
    addMsg('assistant', `Error: ${err.message}`);
    toast('Chat error: ' + err.message, true);
  }
});

// Enter to send, Shift+Enter for newline
chatText.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    chatForm.requestSubmit();
  }
});

// Image generation
const imageForm = document.getElementById('image-form');
const imagePrompt = document.getElementById('image-prompt');
const imageModel = document.getElementById('image-model');
const imageResult = document.getElementById('image-result');

imageForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const prompt = imagePrompt.value.trim();
  if (!prompt) return;
  imageResult.innerHTML = '<span class="muted">Generating...</span>';
  try {
    const Puter = await ensurePuter();
    const result = await Puter.ai.images.generate({
      model: imageModel.value,
      prompt,
      size: '512x512'
    });
    // Assuming base64 result
    imageResult.innerHTML = '';
    const imgs = Array.isArray(result?.data) ? result.data : [result];
    imgs.forEach(img => {
      const src = img?.b64_json ? `data:image/png;base64,${img.b64_json}` : img?.url;
      if (src) {
        const el = document.createElement('img');
        el.src = src;
        imageResult.appendChild(el);
      }
    });
  } catch (err) {
    console.error(err);
    imageResult.innerHTML = `<span class="muted">Error: ${err.message}</span>`;
    toast('Image error: ' + err.message, true);
  }
});

// TTS
const ttsForm = document.getElementById('tts-form');
const ttsText = document.getElementById('tts-text');
const ttsVoice = document.getElementById('tts-voice');
const ttsAudio = document.getElementById('tts-audio');

ttsForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const input = ttsText.value.trim();
  if (!input) return;
  try {
    const Puter = await ensurePuter();
    const audio = await Puter.ai.audio.speech.create({
      input,
      model: 'gpt-4o-mini-tts',
      voice: ttsVoice.value,
      format: 'mp3'
    });
    const blob = new Blob([audio], { type: 'audio/mpeg' });
    const url = URL.createObjectURL(blob);
    ttsAudio.src = url;
    ttsAudio.play();
  } catch (err) {
    console.error(err);
    toast('TTS error: ' + err.message, true);
  }
});

// STT
const sttStart = document.getElementById('stt-start');
const sttStop = document.getElementById('stt-stop');
const sttOutput = document.getElementById('stt-output');

let mediaRecorder;
let audioChunks = [];

sttStart.addEventListener('click', async () => {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    mediaRecorder = new MediaRecorder(stream);
    audioChunks = [];
    mediaRecorder.ondataavailable = (e) => audioChunks.push(e.data);
    mediaRecorder.onstop = async () => {
      try {
        const blob = new Blob(audioChunks, { type: 'audio/webm' });
        const arrayBuf = await blob.arrayBuffer();
        const Puter = await ensurePuter();
        const text = await Puter.ai.audio.transcriptions.create({
          file: new Uint8Array(arrayBuf),
          model: 'whisper-1'
        });
        sttOutput.value = typeof text === 'string' ? text : (text?.text || JSON.stringify(text, null, 2));
      } catch (err) {
        console.error(err);
        sttOutput.value = 'Error: ' + err.message;
      }
    };
    mediaRecorder.start();
    sttStart.disabled = true;
    sttStop.disabled = false;
    toast('Recording…');
  } catch (err) {
    console.error(err);
    toast('Mic error: ' + err.message, true);
  }
});

sttStop.addEventListener('click', () => {
  if (mediaRecorder && mediaRecorder.state !== 'inactive') {
    mediaRecorder.stop();
  }
  sttStart.disabled = false;
  sttStop.disabled = true;
  toast('Stopped recording');
});

// Embeddings
const embedForm = document.getElementById('embed-form');
const embedText = document.getElementById('embed-text');
const embedModel = document.getElementById('embed-model');
const embedOutput = document.getElementById('embed-output');

embedForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const input = embedText.value.trim();
  if (!input) return;
  embedOutput.textContent = 'Generating...';
  try {
    const Puter = await ensurePuter();
    const res = await Puter.ai.embeddings.create({
      model: embedModel.value,
      input
    });
    const vector = res?.data?.[0]?.embedding || res?.embedding || res;
    embedOutput.textContent = JSON.stringify(vector, null, 2);
  } catch (err) {
    console.error(err);
    embedOutput.textContent = 'Error: ' + err.message;
    toast('Embedding error: ' + err.message, true);
  }
});

// Toast helpers
const toastEl = document.getElementById('toast');
function toast(message, isError = false) {
  if (!toastEl) return;
  toastEl.textContent = message;
  toastEl.classList.remove('hidden');
  toastEl.style.borderColor = isError ? '#b91c1c' : 'var(--border)';
  clearTimeout(toastEl._timer);
  toastEl._timer = setTimeout(() => toastEl.classList.add('hidden'), 2200);
}


