
const admin = require('firebase-admin');

function getAdmin() {
  if (!admin.apps.length) {
    const privateKey = (process.env.FIREBASE_PRIVATE_KEY || '').replace(/\\n/g, '\n');

    if (
      !process.env.FIREBASE_PROJECT_ID ||
      !process.env.FIREBASE_CLIENT_EMAIL ||
      !privateKey
    ) {
      throw new Error('Firebase Admin environment variables are not configured.');
    }

    admin.initializeApp({
      credential: admin.credential.cert({
        projectId: process.env.FIREBASE_PROJECT_ID,
        clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
        privateKey
      })
    });
  }

  return admin;
}

async function requireAdmin(req) {
  const a = getAdmin();
  const header = req.headers.authorization || '';

  if (!header.startsWith('Bearer ')) {
    throw Object.assign(new Error('Sign in required.'), { status: 401 });
  }

  const decoded = await a.auth().verifyIdToken(header.slice(7));

  const ref = await a.firestore()
    .collection('admins')
    .doc(decoded.uid)
    .get();

  // Temporary diagnostic log
  console.log('ADMIN CHECK:', {
    uid: decoded.uid,
    documentExists: ref.exists,
    role: ref.exists ? ref.data().role : null,
    active: ref.exists ? ref.data().active : null
  });

  if (
    !ref.exists ||
    ref.data().role !== 'admin' ||
    ref.data().active !== true
  ) {
    throw Object.assign(new Error('Administrator access denied.'), {
      status: 403
    });
  }

  return { admin: a, user: decoded };
}

function sendError(res, error) {
  console.error(error);
  res.status(error.status || 500).json({
    error: error.message || 'Server error'
  });
}

module.exports = { getAdmin, requireAdmin, sendError };
