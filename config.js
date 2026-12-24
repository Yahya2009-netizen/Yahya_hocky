/* إعدادات الأونلاين (اختياري).
   اللعبة تستعمل سيرفر PeerJS المجاني. إذا الاتصال ما ينجحش في 4G،
   دير حساب عند مزود TURN وحط المعلومات تاعك هنا ومن بعد نحي التعليق:

window.PEER_OPTS = {
  config: { iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'turn:YOUR_SERVER:3478', username: 'USER', credential: 'PASSWORD' }
  ] }
};
*/
