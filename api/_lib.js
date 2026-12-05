
const admin = require('firebase-admin');

function getAdmin() {
  if (!admin.apps.length) {
    const projectId = (process.env.FIREBASE_PROJECT_ID || '').trim();
    const clientEmail = (process.env.FIREBASE_CLIENT_EMAIL || '').trim();
    const privateKey = (process.env.FIREBASE_PRIVATE_KEY || '')
      .replace(/\\n/g, '\n')
      .trim();

    if (!projectId || !clientEmail || !privateKey) {
      throw new Error('Firebase Admin environment variables are not configured.');
    }

    admin.initializeApp({
      credential: admin.credential.cert({
        projectId,
        clientEmail,
        privateKey
      }),
      projectId
    });
  }

  return admin;
}

async function requireAdmin(req) {
  const a = getAdmin();

  const header = req.headers.authorization || '';

  if (!header.startsWith('Bearer ')) {
    throw Object.assign(new Error('Sign in required.'), {
      status: 401
    });
  }

  const decoded = await a.auth().verifyIdToken(header.slice(7));

  const projectId = a.app().options.projectId;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL || '';

  console.log('FIREBASE CONNECTION CHECK:', {
    configuredProjectId: projectId,
    tokenAudience: decoded.aud,
    tokenIssuer: decoded.iss,
    serviceAccountEmail: clientEmail,
    adminUid: decoded.uid,
    database: '(default)'
  });

  const ref = await a.firestore()
    .collection('admins')
    .doc(decoded.uid)
    .get();

  const data = ref.exists ? ref.data() : null;

  console.log('ADMIN DOCUMENT CHECK:', {
    documentPath: `admins/${decoded.uid}`,
    documentExists: ref.exists,
    role: data ? data.role : null,
    active: data ? data.active : null
  });

  if (
    !ref.exists ||
    data.role !== 'admin' ||
    data.active !== true
  ) {
    throw Object.assign(new Error('Administrator access denied.'), {
      status: 403
    });
  }

  return {
    admin: a,
    user: decoded
  };
}

function sendError(res, error) {
  console.error(error);

  res.status(error.status || 500).json({
    error: error.message || 'Server error'
  });
}

module.exports = {
  getAdmin,
  requireAdmin,
  sendError
};
