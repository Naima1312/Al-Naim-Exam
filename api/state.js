let sharedState = {
  students: [],
  exams: [],
  attempts: [],
  updatedAt: 0,
};

export default function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method === 'GET') {
    return res.status(200).json({ success: true, state: sharedState });
  }

  if (req.method === 'POST') {
    const { students, exams, attempts, updatedAt = Date.now() } = req.body || {};
    if (updatedAt >= (sharedState.updatedAt || 0)) {
      if (students !== undefined) sharedState.students = students;
      if (exams !== undefined) sharedState.exams = exams;
      if (attempts !== undefined) sharedState.attempts = attempts;
      sharedState.updatedAt = updatedAt;
    }
    return res.status(200).json({ success: true, state: sharedState });
  }

  return res.status(405).json({ success: false, message: 'Method not allowed' });
}
