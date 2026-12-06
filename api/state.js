import fs from 'fs';
import path from 'path';

const STATE_FILE = path.join(process.env.VERCEL ? '/tmp' : process.cwd(), 'alnaim_state.json');

function loadState() {
  try {
    if (fs.existsSync(STATE_FILE)) {
      const data = fs.readFileSync(STATE_FILE, 'utf8');
      return JSON.parse(data);
    }
  } catch (e) {
    console.error("Error reading state file:", e);
  }
  return {
    students: [],
    exams: [],
    attempts: [],
    adminCreds: { username: 'admin', password: 'admin123' },
    updatedAt: 0,
  };
}

function saveState(state) {
  try {
    fs.writeFileSync(STATE_FILE, JSON.stringify(state, null, 2), 'utf8');
  } catch (e) {
    console.error("Error writing state file:", e);
  }
}

export default function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  let currentState = loadState();

  if (req.method === 'GET') {
    return res.status(200).json({ success: true, state: currentState });
  }

  if (req.method === 'POST') {
    const { students, exams, attempts, adminCreds, updatedAt = Date.now() } = req.body || {};
    
    if (updatedAt >= (currentState.updatedAt || 0)) {
      if (students !== undefined) currentState.students = students;
      if (exams !== undefined) currentState.exams = exams;
      if (attempts !== undefined) currentState.attempts = attempts;
      if (adminCreds !== undefined) currentState.adminCreds = adminCreds;
      currentState.updatedAt = updatedAt;
      saveState(currentState);
    }
    return res.status(200).json({ success: true, state: currentState });
  }

  return res.status(405).json({ success: false, message: 'Method not allowed' });
}
