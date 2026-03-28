// ===== CHATWAVE FULL APP =====

let ME = null, currentChat = null, allChats = [], callLogs = [];
let callTimer = null, callSeconds = 0;
let localStream = null, peerConn = null;
let vcMuted = false, vcCamOff = false, micMuted = false, speakerOn = true;
let voiceRecorder = null, voiceChunks = [], vrInterval = null, vrSeconds = 0;
let currentCallType = null, pendingCall = null;
let pollInterval = null;

// ===== INIT =====
function init() {
  const email = localStorage.getItem('cw_current');
  if (!email) { window.location.href = 'index.html'; return; }
  ME = getUsers()[email];
  if (!ME) { window.location.href = 'index.html'; return; }
  document.getElementById('myAvatar').textContent = ME.avatar;
  document.getElementById('myName').textContent = ME.name;
  document.getElementById('myStatusText').textContent = '● ' + (ME.status ? ME.status.slice(0,20) : 'Online');
  allChats = getUserChats();
  callLogs = getCallLogs();
  renderChatList();
  pollInterval = setInterval(poll, 1500);
}

// ===== DATA =====
function getUsers() { return JSON.parse(localStorage.getItem('cw_users') || '{}'); }
function saveUsers(u) { localStorage.setItem('cw_users', JSON.stringify(u)); }
function getMsgs(cid) { return JSON.parse(localStorage.getItem('msg_' + cid) || '[]'); }
function saveMsgs(cid, m) { localStorage.setItem('msg_' + cid, JSON.stringify(m)); }
function getChatId(a, b) { return [a, b].sort().join('__'); }
function getUserChats() { return JSON.parse(localStorage.getItem('chats_' + ME.email) || '[]'); }
function saveUserChats(c) { localStorage.setItem('chats_' + ME.email, JSON.stringify(c)); }
function getCallLogs() { return JSON.parse(localStorage.getItem('calllogs_' + ME.email) || '[]'); }
function saveCallLogs(l) { localStorage.setItem('calllogs_' + ME.email, JSON.stringify(l)); }

// ===== POLL =====
function poll() {
  if (currentChat) renderMessages();
  renderChatList();
  checkIncomingCalls();
}

function checkIncomingCalls() {
  const key = 'call_' + ME.email;
  const call = JSON.parse(localStorage.getItem(key) || 'null');
  if (call && call.status === 'ringing' && call.from !== ME.email) {
    if (document.getElementById('incomingCall').style.display === 'none') {
      showIncomingCall(call);
    }
  }
}

// ===== CHAT LIST =====
function renderChatList(filter = '') {
  const list = document.getElementById('chatsPane');
  const users = getUsers();
  let chats = allChats;
  if (filter) chats = chats.filter(c => {
    const u = users[c.email];
    return u && (u.name.toLowerCase().includes(filter) || c.email.includes(filter));
  });

  if (!chats.length) {
    list.innerHTML = `<div class="no-chats"><div class="no-chats-icon">${filter ? '🔍' : '💬'}</div><p>${filter ? 'No results' : 'No chats yet.<br>Tap ✏️ to start!'}</p></div>`;
    return;
  }
  list.innerHTML = chats.map(c => {
    const u = users[c.email]; if (!u) return '';
    const cid = getChatId(ME.email, c.email);
    const msgs = getMsgs(cid);
    const last = msgs[msgs.length - 1];
    const unread = msgs.filter(m => m.from !== ME.email && !m.read).length;
    const preview = last ? getPreviewText(last) : 'Say hello! 👋';
    const active = currentChat && currentChat.email === c.email ? ' active' : '';
    return `<div class="chat-item${active}" onclick="openChat('${c.email}')">
      <div class="chat-item-avatar">${u.avatar}</div>
      <div class="chat-item-info">
        <div class="chat-item-top">
          <span class="chat-item-name">${esc(u.name)}</span>
          <span class="chat-item-time">${last ? fmtTime(last.ts) : ''}</span>
        </div>
        <div class="chat-item-bottom">
          <span class="chat-item-preview">${esc(preview)}</span>
          ${unread > 0 ? `<span class="unread-badge">${unread}</span>` : ''}
        </div>
      </div>
    </div>`;
  }).join('');
}

function getPreviewText(msg) {
  if (msg.type === 'image') return '🖼 Photo';
  if (msg.type === 'doc') return '📄 ' + (msg.fileName || 'File');
  if (msg.type === 'audio') return '🎵 Audio';
  if (msg.type === 'voice') return '🎤 Voice message';
  if (msg.type === 'call') return (msg.callType === 'video' ? '📹 ' : '📞 ') + msg.text;
  return msg.text || '';
}

// ===== TABS =====
function switchTab(tab, btn) {
  document.querySelectorAll('.stab').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  document.getElementById('chatsPane').style.display = tab === 'chats' ? 'block' : 'none';
  document.getElementById('callsPane').style.display = tab === 'calls' ? 'block' : 'none';
  if (tab === 'calls') renderCallLogs();
}

function renderCallLogs() {
  const pane = document.getElementById('callsPane');
  const users = getUsers();
  if (!callLogs.length) { pane.innerHTML = '<div class="no-chats"><div class="no-chats-icon">📞</div><p>No call history yet</p></div>'; return; }
  pane.innerHTML = callLogs.slice().reverse().map(log => {
    const u = users[log.with] || { name: log.with, avatar: '👤' };
    const icon = log.missed ? '📵' : (log.type === 'video' ? '📹' : '📞');
    const color = log.missed ? 'color:#e53935' : 'color:var(--green-dark)';
    return `<div class="call-log-item">
      <div class="cl-icon" style="${color}">${icon}</div>
      <div class="cl-info">
        <div class="cl-name">${u.avatar} ${esc(u.name)}</div>
        <div class="cl-detail" style="${color}">${log.missed ? 'Missed' : log.type === 'video' ? 'Video call' : 'Voice call'} · ${fmtTime(log.ts)}</div>
      </div>
      <div class="cl-actions">
        <button class="icon-btn" onclick="openChat('${log.with}'); startCall('voice')" title="Call back">📞</button>
        <button class="icon-btn" onclick="openChat('${log.with}'); startCall('video')" title="Video">📹</button>
      </div>
    </div>`;
  }).join('');
}

// ===== OPEN CHAT =====
function openChat(email) {
  const users = getUsers();
  const user = users[email];
  if (!user) return;
  currentChat = user;
  if (!allChats.find(c => c.email === email)) { allChats.unshift({ email }); }
  else { allChats = [{ email }, ...allChats.filter(c => c.email !== email)]; }
  saveUserChats(allChats);

  document.getElementById('emptyState').style.display = 'none';
  const cv = document.getElementById('chatView');
  cv.style.display = 'flex';
  document.getElementById('chatAvatar').textContent = user.avatar;
  document.getElementById('chatHeaderName').textContent = user.name;
  document.getElementById('chatHeaderSub').textContent = user.status || 'online';

  const cid = getChatId(ME.email, email);
  const msgs = getMsgs(cid);
  msgs.forEach(m => { if (m.from !== ME.email) m.read = true; });
  saveMsgs(cid, msgs);

  renderMessages();
  renderChatList();
  closeAllMenus();
  if (window.innerWidth <= 700) document.getElementById('sidebar').classList.add('hidden');
  document.getElementById('msgInput').focus();
}

function closeChat() {
  currentChat = null;
  document.getElementById('chatView').style.display = 'none';
  document.getElementById('emptyState').style.display = 'flex';
  document.getElementById('sidebar').classList.remove('hidden');
  renderChatList();
}

// ===== RENDER MESSAGES =====
function renderMessages() {
  if (!currentChat) return;
  const cid = getChatId(ME.email, currentChat.email);
  const msgs = getMsgs(cid);
  const area = document.getElementById('messagesArea');
  const wasAtBottom = area.scrollHeight - area.scrollTop - area.clientHeight < 60;

  let html = '', lastDate = '';
  msgs.forEach(m => {
    const date = new Date(m.ts).toLocaleDateString('en-US', { day: 'numeric', month: 'long', year: 'numeric' });
    if (date !== lastDate) {
      html += `<div class="date-divider"><span>${date}</span></div>`;
      lastDate = date;
    }
    const isOut = m.from === ME.email;
    html += renderBubble(m, isOut);
  });

  if (!html) html = `<div style="text-align:center;color:var(--muted);margin-top:50px;font-size:.9rem">No messages yet. Say hello! 👋</div>`;
  area.innerHTML = html;
  if (wasAtBottom) area.scrollTop = area.scrollHeight;

  // Attach image click listeners
  area.querySelectorAll('.msg-img').forEach(img => {
    img.onclick = () => openImgViewer(img.src);
  });
  // Audio players
  area.querySelectorAll('.audio-play-btn').forEach(btn => {
    btn.onclick = () => playAudio(btn);
  });
}

function renderBubble(m, isOut) {
  const time = fmtTime(m.ts);
  const meta = `<div class="msg-meta"><span>${time}</span>${isOut ? `<span class="msg-ticks">${m.read ? '✓✓' : '✓'}</span>` : ''}</div>`;

  let content = '';
  if (m.type === 'image') {
    content = `<div class="msg-img-wrap"><img class="msg-img" src="${m.data}" alt="Image" loading="lazy"/>${m.text ? `<div class="img-caption">${esc(m.text)}</div>` : ''}</div>`;
  } else if (m.type === 'doc') {
    content = `<a class="msg-file" href="${m.data}" download="${m.fileName}" target="_blank">
      <span class="msg-file-icon">📄</span>
      <div class="msg-file-info">
        <div class="fn">${esc(m.fileName)}</div>
        <div class="fs">${m.fileSize || ''} · Tap to download</div>
      </div>
    </a>`;
  } else if (m.type === 'audio') {
    content = renderAudioBubble(m);
  } else if (m.type === 'voice') {
    content = renderVoiceBubble(m);
  } else if (m.type === 'call') {
    const icon = m.callType === 'video' ? '📹' : '📞';
    content = `<div style="display:flex;align-items:center;gap:8px;color:var(--muted);font-size:.85rem">${icon} <span>${esc(m.text)}</span></div>`;
  } else {
    content = `<div style="white-space:pre-wrap">${esc(m.text)}</div>`;
  }

  return `<div class="msg-bubble ${isOut ? 'out' : 'in'}">
    <div class="msg-content">${content}</div>
    ${meta}
  </div>`;
}

function renderAudioBubble(m) {
  const bars = Array.from({length:20}, () => {
    const h = 4 + Math.random() * 20;
    return `<span style="height:${h}px"></span>`;
  }).join('');
  return `<div class="msg-audio">
    <button class="audio-play-btn" data-src="${m.data}">▶</button>
    <div class="audio-wave">${bars}</div>
    <span class="audio-duration">${m.duration || '0:00'}</span>
  </div>`;
}

function renderVoiceBubble(m) {
  const bars = Array.from({length:20}, () => {
    const h = 4 + Math.random() * 20;
    return `<span style="height:${h}px"></span>`;
  }).join('');
  return `<div class="msg-audio">
    <button class="audio-play-btn" data-src="${m.data}">▶</button>
    <div class="audio-wave">${bars}</div>
    <span class="audio-duration">🎤 ${m.duration || '0:00'}</span>
  </div>`;
}

// ===== SEND MESSAGE =====
function sendMessage() {
  if (!currentChat) return;
  const input = document.getElementById('msgInput');
  const text = input.value.trim();
  if (!text) return;
  pushMsg({ type: 'text', text, from: ME.email, ts: Date.now(), read: false });
  input.value = '';
}

function pushMsg(msg) {
  const cid = getChatId(ME.email, currentChat.email);
  const msgs = getMsgs(cid);
  msgs.push(msg);
  saveMsgs(cid, msgs);
  ensureOtherHasChat();
  renderMessages();
  renderChatList();
}

function ensureOtherHasChat() {
  const other = currentChat.email;
  const key = 'chats_' + other;
  const chats = JSON.parse(localStorage.getItem(key) || '[]');
  if (!chats.find(c => c.email === ME.email)) {
    chats.unshift({ email: ME.email });
    localStorage.setItem(key, JSON.stringify(chats));
  } else {
    const idx = chats.findIndex(c => c.email === ME.email);
    if (idx > 0) { chats.unshift(chats.splice(idx, 1)[0]); localStorage.setItem(key, JSON.stringify(chats)); }
  }
}

function handleKey(e) {
  if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); }
}

function onTyping() {
  // Could signal typing indicator
}

// ===== FILE SENDING =====
function sendFile(input, type) {
  if (!currentChat || !input.files[0]) return;
  const file = input.files[0];
  const reader = new FileReader();
  closeAllMenus();
  reader.onload = (e) => {
    const data = e.target.result;
    const sizeStr = formatFileSize(file.size);
    if (type === 'image') {
      pushMsg({ type: 'image', data, text: '', from: ME.email, ts: Date.now(), read: false });
    } else if (type === 'audio') {
      pushMsg({ type: 'audio', data, fileName: file.name, fileSize: sizeStr, duration: '?', from: ME.email, ts: Date.now(), read: false });
    } else {
      pushMsg({ type: 'doc', data, fileName: file.name, fileSize: sizeStr, from: ME.email, ts: Date.now(), read: false });
    }
  };
  reader.readAsDataURL(file);
  input.value = '';
}

function formatFileSize(bytes) {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / 1048576).toFixed(1) + ' MB';
}

// ===== VOICE MESSAGES =====
function startVoiceMsg() {
  if (!currentChat) return;
  if (!navigator.mediaDevices) { alert('Microphone not supported in this browser.'); return; }
  document.getElementById('voiceRecBar').style.display = 'flex';
  document.getElementById('micBtn').classList.add('recording');
  vrSeconds = 0;
  document.getElementById('vrTime').textContent = '0:00';
  vrInterval = setInterval(() => {
    vrSeconds++;
    const m = Math.floor(vrSeconds / 60);
    const s = vrSeconds % 60;
    document.getElementById('vrTime').textContent = `${m}:${s.toString().padStart(2,'0')}`;
  }, 1000);

  navigator.mediaDevices.getUserMedia({ audio: true }).then(stream => {
    voiceChunks = [];
    voiceRecorder = new MediaRecorder(stream);
    voiceRecorder.ondataavailable = e => voiceChunks.push(e.data);
    voiceRecorder.onstop = () => {
      const blob = new Blob(voiceChunks, { type: 'audio/webm' });
      const reader = new FileReader();
      reader.onload = ev => {
        const dur = `${Math.floor(vrSeconds/60)}:${(vrSeconds%60).toString().padStart(2,'0')}`;
        pushMsg({ type: 'voice', data: ev.target.result, duration: dur, from: ME.email, ts: Date.now(), read: false });
      };
      reader.readAsDataURL(blob);
      stream.getTracks().forEach(t => t.stop());
    };
    voiceRecorder.start();
  }).catch(() => { stopVoiceMsg(); alert('Microphone access denied.'); });
}

function stopVoiceMsg() {
  document.getElementById('voiceRecBar').style.display = 'none';
  document.getElementById('micBtn').classList.remove('recording');
  clearInterval(vrInterval);
  if (voiceRecorder && voiceRecorder.state === 'recording') voiceRecorder.stop();
}

// ===== AUDIO PLAYBACK =====
let currentAudio = null;
function playAudio(btn) {
  const src = btn.getAttribute('data-src');
  if (currentAudio) { currentAudio.pause(); currentAudio = null; document.querySelectorAll('.audio-play-btn').forEach(b => b.textContent = '▶'); }
  const audio = new Audio(src);
  currentAudio = audio;
  btn.textContent = '⏸';
  audio.play();
  audio.onended = () => { btn.textContent = '▶'; currentAudio = null; };
}

// ===== EMOJI =====
function toggleEmoji() {
  const p = document.getElementById('emojiPicker');
  p.classList.toggle('open');
  document.getElementById('attachMenu').classList.remove('open');
}

document.addEventListener('DOMContentLoaded', () => {
  const picker = document.getElementById('emojiPicker');
  picker.addEventListener('click', e => {
    const ch = e.target.textContent.trim();
    if (ch && ch.length <= 2 && ch !== picker.textContent) {
      document.getElementById('msgInput').value += ch;
      document.getElementById('msgInput').focus();
      picker.classList.remove('open');
    }
  });
});

function toggleAttach() {
  document.getElementById('attachMenu').classList.toggle('open');
  document.getElementById('emojiPicker').classList.remove('open');
}

function closeAllMenus() {
  document.getElementById('emojiPicker').classList.remove('open');
  document.getElementById('attachMenu').classList.remove('open');
  document.getElementById('chatMenu') && document.getElementById('chatMenu').classList.remove('open');
}

// ===== CHAT MENU =====
function toggleChatMenu() {
  document.getElementById('chatMenu').classList.toggle('open');
}

function clearChat() {
  if (!currentChat) return;
  if (!confirm('Clear all messages in this chat?')) return;
  const cid = getChatId(ME.email, currentChat.email);
  saveMsgs(cid, []);
  renderMessages();
  closeAllMenus();
}

function muteChat() { alert('Chat muted! (Demo feature)'); closeAllMenus(); }

// ===== IMAGE VIEWER =====
function openImgViewer(src) {
  document.getElementById('imgViewer').style.display = 'flex';
  document.getElementById('imgViewerImg').src = src;
  document.getElementById('imgDownloadBtn').href = src;
}
function closeImgViewer() { document.getElementById('imgViewer').style.display = 'none'; }

// ===== CALLS (WebRTC + localStorage signaling) =====
function startCall(type) {
  if (!currentChat) return;
  currentCallType = type;
  const callData = {
    from: ME.email,
    to: currentChat.email,
    type,
    status: 'ringing',
    ts: Date.now()
  };
  localStorage.setItem('call_' + currentChat.email, JSON.stringify(callData));
  localStorage.setItem('call_' + ME.email, JSON.stringify({ ...callData, status: 'calling' }));

  if (type === 'video') showVideoCall();
  else showVoiceCall();
}

function showVoiceCall() {
  const ov = document.getElementById('voiceCallOverlay');
  ov.style.display = 'flex';
  document.getElementById('voiceCallAvatar').textContent = currentChat.avatar;
  document.getElementById('voiceCallName').textContent = currentChat.name;
  document.getElementById('voiceCallStatus').textContent = 'Calling…';
  document.getElementById('voiceCallTimer').style.display = 'none';
  document.getElementById('voiceCallTimer').textContent = '00:00';
  callSeconds = 0;

  // Simulate call connecting after 3s (since no real peer)
  setTimeout(() => {
    const callKey = 'call_' + ME.email;
    const call = JSON.parse(localStorage.getItem(callKey) || 'null');
    if (call && call.status !== 'ended') {
      connectCall();
    }
  }, 3000);

  // Try real WebRTC audio
  if (navigator.mediaDevices) {
    navigator.mediaDevices.getUserMedia({ audio: true }).then(stream => {
      localStream = stream;
    }).catch(() => {});
  }
}

function showVideoCall() {
  const ov = document.getElementById('videoCallOverlay');
  ov.style.display = 'flex';
  document.getElementById('vcName').textContent = currentChat.name;
  document.getElementById('vcTimer').textContent = '00:00';
  callSeconds = 0;

  if (navigator.mediaDevices) {
    navigator.mediaDevices.getUserMedia({ video: true, audio: true }).then(stream => {
      localStream = stream;
      document.getElementById('localVideo').srcObject = stream;
    }).catch(() => {
      // Show avatar instead of video
      const rv = document.getElementById('remoteVideo');
      rv.style.display = 'none';
      document.getElementById('videoCallOverlay').style.background = `linear-gradient(160deg, var(--teal), var(--green-dark))`;
    });
  }

  setTimeout(() => connectCall(), 3000);
}

function connectCall() {
  document.getElementById('voiceCallStatus') && (document.getElementById('voiceCallStatus').textContent = 'Connected');
  const timerEl = document.getElementById('voiceCallTimer');
  if (timerEl) timerEl.style.display = 'block';

  callTimer = setInterval(() => {
    callSeconds++;
    const m = String(Math.floor(callSeconds / 60)).padStart(2, '0');
    const s = String(callSeconds % 60).padStart(2, '0');
    const str = `${m}:${s}`;
    if (document.getElementById('voiceCallTimer')) document.getElementById('voiceCallTimer').textContent = str;
    if (document.getElementById('vcTimer')) document.getElementById('vcTimer').textContent = str;
  }, 1000);
}

function endCall(type) {
  clearInterval(callTimer);
  callTimer = null;

  // Log the call
  if (currentChat) {
    const dur = callSeconds;
    const missed = dur === 0;
    callLogs.push({ with: currentChat.email, type, ts: Date.now(), missed, duration: callSeconds });
    saveCallLogs(callLogs);

    // Push call message to chat
    const durStr = dur > 0 ? `${Math.floor(dur/60)}:${(dur%60).toString().padStart(2,'0')}` : '';
    pushMsg({
      type: 'call',
      callType: type,
      text: dur > 0 ? `${type === 'video' ? 'Video' : 'Voice'} call · ${durStr}` : `Missed ${type} call`,
      from: ME.email,
      ts: Date.now(),
      read: false
    });
  }

  // Clean up streams
  if (localStream) { localStream.getTracks().forEach(t => t.stop()); localStream = null; }
  localStorage.removeItem('call_' + ME.email);
  if (currentChat) localStorage.removeItem('call_' + currentChat.email);

  document.getElementById('voiceCallOverlay').style.display = 'none';
  document.getElementById('videoCallOverlay').style.display = 'none';
  callSeconds = 0;
}

// ===== INCOMING CALL =====
function showIncomingCall(call) {
  pendingCall = call;
  const users = getUsers();
  const caller = users[call.from] || { name: call.from, avatar: '👤' };
  document.getElementById('icAvatar').textContent = caller.avatar;
  document.getElementById('icName').textContent = caller.name;
  document.getElementById('icType').textContent = call.type === 'video' ? '📹 Video Call' : '📞 Voice Call';
  document.getElementById('incomingCall').style.display = 'flex';
}

function acceptCall() {
  document.getElementById('incomingCall').style.display = 'none';
  if (!pendingCall) return;
  const users = getUsers();
  const caller = users[pendingCall.from];
  if (caller) {
    // Open chat with caller
    if (!allChats.find(c => c.email === caller.email)) { allChats.unshift({ email: caller.email }); saveUserChats(allChats); }
    currentChat = caller;
    document.getElementById('emptyState').style.display = 'none';
    document.getElementById('chatView').style.display = 'flex';
    document.getElementById('chatAvatar').textContent = caller.avatar;
    document.getElementById('chatHeaderName').textContent = caller.name;
  }
  currentCallType = pendingCall.type;
  if (pendingCall.type === 'video') showVideoCall();
  else showVoiceCall();
  connectCall(); // Accept = already connected
  pendingCall = null;
}

function rejectCall() {
  document.getElementById('incomingCall').style.display = 'none';
  if (pendingCall) {
    localStorage.removeItem('call_' + ME.email);
    localStorage.removeItem('call_' + pendingCall.from);
    pendingCall = null;
  }
}

// ===== CALL CONTROLS =====
function toggleMuteMic() {
  micMuted = !micMuted;
  const btn = document.getElementById('muteMicBtn');
  btn.textContent = micMuted ? '🔇' : '🎤';
  btn.classList.toggle('muted', micMuted);
  if (localStream) localStream.getAudioTracks().forEach(t => t.enabled = !micMuted);
}

function toggleSpeaker() {
  speakerOn = !speakerOn;
  const btn = document.getElementById('speakerBtn');
  btn.textContent = speakerOn ? '🔊' : '🔈';
}

function toggleVcMic() {
  vcMuted = !vcMuted;
  const btn = document.getElementById('vcMuteBtn');
  btn.textContent = vcMuted ? '🔇' : '🎤';
  btn.classList.toggle('muted', vcMuted);
  if (localStream) localStream.getAudioTracks().forEach(t => t.enabled = !vcMuted);
}

function toggleVcCam() {
  vcCamOff = !vcCamOff;
  const btn = document.getElementById('vcCamBtn');
  btn.textContent = vcCamOff ? '📷' : '📷';
  btn.classList.toggle('cam-off', vcCamOff);
  if (localStream) localStream.getVideoTracks().forEach(t => t.enabled = !vcCamOff);
}

function flipCamera() { alert('Camera flip: available on mobile browsers with rear camera'); }

function toggleVcFullscreen() {
  const el = document.getElementById('videoCallOverlay');
  if (!document.fullscreenElement) el.requestFullscreen && el.requestFullscreen();
  else document.exitFullscreen && document.exitFullscreen();
}

// ===== NEW CHAT MODAL =====
function openNewChat() {
  document.getElementById('newChatModal').style.display = 'flex';
  document.getElementById('newChatEmail').value = '';
  document.getElementById('newChatMsg').textContent = '';
  setTimeout(() => document.getElementById('newChatEmail').focus(), 100);
}
function closeNewChat() { document.getElementById('newChatModal').style.display = 'none'; }
function startNewChat() {
  const email = document.getElementById('newChatEmail').value.trim().toLowerCase();
  const msg = document.getElementById('newChatMsg');
  if (!email) { msg.style.color = '#e53935'; msg.textContent = 'Enter an email.'; return; }
  if (email === ME.email) { msg.style.color = '#e53935'; msg.textContent = "That's your own email!"; return; }
  const users = getUsers();
  if (!users[email]) { msg.style.color = '#e53935'; msg.textContent = `No user: ${email}`; return; }
  closeNewChat();
  openChat(email);
}

// ===== PROFILE =====
function openProfile() {
  document.getElementById('profileModal').style.display = 'flex';
  document.getElementById('profileBigAv').textContent = ME.avatar;
  document.getElementById('profileName').textContent = ME.name;
  document.getElementById('profileEmail').textContent = ME.email;
  document.getElementById('statusInput').value = ME.status || '';
  document.querySelectorAll('#profileAvGrid .av-opt').forEach(a => {
    a.classList.toggle('selected', a.textContent === ME.avatar);
  });
}
function changeMyAv(el) {
  document.querySelectorAll('#profileAvGrid .av-opt').forEach(a => a.classList.remove('selected'));
  el.classList.add('selected');
  document.getElementById('profileBigAv').textContent = el.textContent;
}
function saveProfile() {
  const status = document.getElementById('statusInput').value.trim();
  const avatar = document.querySelector('#profileAvGrid .av-opt.selected')?.textContent || ME.avatar;
  const users = getUsers();
  users[ME.email].status = status;
  users[ME.email].avatar = avatar;
  saveUsers(users);
  ME.status = status;
  ME.avatar = avatar;
  document.getElementById('myAvatar').textContent = avatar;
  document.getElementById('myStatusText').textContent = '● ' + (status || 'Online').slice(0, 20);
  closeProfileModal();
}
function closeProfileModal() { document.getElementById('profileModal').style.display = 'none'; }

// ===== CONTACT INFO =====
function openContactInfo() {
  if (!currentChat) return;
  document.getElementById('contactInfoModal').style.display = 'flex';
  document.getElementById('ciAvatar').textContent = currentChat.avatar;
  document.getElementById('ciName').textContent = currentChat.name;
  document.getElementById('ciEmail').textContent = currentChat.email;
  document.getElementById('ciStatus').textContent = currentChat.status || 'Hey there!';
}
function closeContactInfo() { document.getElementById('contactInfoModal').style.display = 'none'; }

// ===== SEARCH =====
function searchChats(val) { renderChatList(val.toLowerCase().trim()); }

// ===== LOGOUT =====
function logout() {
  if (!confirm('Logout from ChatWave?')) return;
  clearInterval(pollInterval);
  localStorage.removeItem('cw_current');
  window.location.href = 'index.html';
}

// ===== MODAL OVERLAY CLOSE =====
function closeModalOvl(e) { if (e.target === e.currentTarget) e.currentTarget.style.display = 'none'; }

// ===== UTILS =====
function fmtTime(ts) {
  const d = new Date(ts), now = new Date();
  if (d.toDateString() === now.toDateString()) return d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
  return d.toLocaleDateString('en-US', { day: 'numeric', month: 'short' });
}

function esc(s) {
  return String(s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

// Close menus on outside click
document.addEventListener('click', e => {
  if (!e.target.closest('.emoji-btn') && !e.target.closest('.emoji-picker')) document.getElementById('emojiPicker')?.classList.remove('open');
  if (!e.target.closest('.attach-btn') && !e.target.closest('.attach-menu')) document.getElementById('attachMenu')?.classList.remove('open');
  if (!e.target.closest('.chat-header-actions')) document.getElementById('chatMenu')?.classList.remove('open');
});

// ===== BOOT =====
window.addEventListener('DOMContentLoaded', init);
