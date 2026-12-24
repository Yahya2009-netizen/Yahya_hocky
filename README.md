# Yahya Hockey
لعبة هوكي هوائي PWA: ضد الذكاء الاصطناعي بلا أنترنت، وأونلاين بين لاعبين (WebRTC عبر PeerJS).

## النشر على GitHub Pages
1. دير مستودع Public جديد.
2. Add file ثم Upload files: ارفع كل الملفات اللي داخل هاذ المجلد (ماشي ملف zip).
3. Settings ثم Pages: Source = Deploy from a branch، ومن بعد main و / (root) ثم Save.
4. افتح الرابط https://USERNAME.github.io/REPO/ وثبّت اللعبة.

كي تبدّل أي ملف، بدّل رقم CACHE في sw.js (مثلا v2) باش يوصل التحديث.

PeerJS مكتبة برخصة MIT.
Created by Yahya

## الأونلاين في 4G
إذا الاتصال ما ينجحش، لازم سيرفر TURN: اقرا التعليق في config.js.

إذا الاتصال المباشر ما ينجحش، اللعبة تستعمل سيرفر وسيط عمومي (relay.js). المعلومات والدردشة تقدر تتقرا من الغير، ما تبعثش حوايج خاصة.
