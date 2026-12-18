// إعدادات المشروع — المفتاح العام بس (publishable). مفيش أي مفتاح سري هنا.
window.SHILLA = {
  SUPABASE_URL: 'https://ltybrmhzyxmcdjpwgzca.supabase.co',
  SUPABASE_ANON_KEY: 'sb_publishable_JDYImEoSKqIKj7GUu83eFg_nJ2oGSMB',
  VERSION: '3.0.1',
  MAX_UPLOAD: 100 * 1024 * 1024,
  ICE: {
    iceServers: [
      { urls: 'stun:stun.l.google.com:19302' },
      { urls: 'stun:stun.relay.metered.ca:80' },
      { urls: 'turn:global.relay.metered.ca:80', username: 'f7c08b43847cae4d248de0bd', credential: '8X7y7bqlMk8d8T3t' },
      { urls: 'turn:global.relay.metered.ca:80?transport=tcp', username: 'f7c08b43847cae4d248de0bd', credential: '8X7y7bqlMk8d8T3t' },
      { urls: 'turn:global.relay.metered.ca:443', username: 'f7c08b43847cae4d248de0bd', credential: '8X7y7bqlMk8d8T3t' },
      { urls: 'turns:global.relay.metered.ca:443?transport=tcp', username: 'f7c08b43847cae4d248de0bd', credential: '8X7y7bqlMk8d8T3t' }
    ],
    iceCandidatePoolSize: 4
  }
};
