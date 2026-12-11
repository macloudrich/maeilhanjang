/* 매일한장: 카카오톡 등 앱 안의 브라우저(인앱 브라우저)에서 열렸을 때 바깥 브라우저로 보내는 안내 화면
   - 인앱 브라우저에서는 홈 화면 설치가 안 되고, 기록(브라우저 저장소)이 지워지거나 따로 놀 수 있어요.
   - 카카오톡: kakaotalk://web/openExternal 로 기본 브라우저(안드로이드 Chrome 등, 아이폰 Safari)를 한 번 자동으로 열어 봐요.
   - 다른 앱(네이버, 인스타그램, 페이스북, 라인 등): 안드로이드는 Chrome intent, 아이폰은 Safari로 여는 방법을 안내해요. */
(function () {
  var ua = navigator.userAgent || '';
  var kakao = /KAKAOTALK/i.test(ua);
  var other = /NAVER\(inapp|Instagram|FBAN|FBAV|FB_IAB|Line\/|DaumApps|everytimeApp|BAND\/|Whale\/.*inapp/i.test(ua);
  if (!kakao && !other) return;
  var isIOS = /iPhone|iPad|iPod/i.test(ua);
  var isAndroid = /Android/i.test(ua);
  var url = location.href;
  var kakaoExt = 'kakaotalk://web/openExternal?url=' + encodeURIComponent(url);
  var chromeIntent = 'intent://' + url.replace(/^https?:\/\//, '') + '#Intent;scheme=https;package=com.android.chrome;end';
  var ss = { get: function (k) { try { return sessionStorage.getItem(k) } catch (e) { return null } }, set: function (k, v) { try { sessionStorage.setItem(k, v) } catch (e) {} } };
  if (ss.get('mh-inapp-skip')) return;

  // 카카오톡은 처음 한 번 자동으로 바깥 브라우저를 열어 봐요(되돌아와도 무한 반복하지 않게 세션당 한 번)
  if (kakao && !ss.get('mh-ext-tried')) { ss.set('mh-ext-tried', '1'); location.href = kakaoExt; }

  var browser = isIOS ? 'Safari' : 'Chrome';
  var openHref = kakao ? kakaoExt : (isAndroid ? chromeIntent : '');
  var where = kakao ? '카카오톡' : '앱';
  var manual = isIOS
    ? (kakao ? '화면 오른쪽 아래 <b>⋯</b>(또는 공유 버튼)을 누르고 <b>Safari로 열기</b>(다른 브라우저로 열기)를 고르세요.'
             : '화면의 <b>⋯</b> 메뉴나 공유 버튼에서 <b>Safari로 열기</b>(브라우저로 열기)를 고르세요.')
    : (kakao ? '화면 오른쪽 위 <b>⋮</b>을 누르고 <b>다른 브라우저로 열기</b>를 고르세요.'
             : '화면의 <b>⋮</b> 메뉴에서 <b>다른 브라우저로 열기</b>(Chrome으로 열기)를 고르세요.');

  var css = '#mh-inapp{position:fixed;inset:0;z-index:10000;overflow:auto;background:#f4f5f2;color:#16181d;font:16px/1.55 "Pretendard Variable",Pretendard,-apple-system,"Apple SD Gothic Neo","Noto Sans KR",sans-serif;padding:max(28px,env(safe-area-inset-top)) 22px calc(28px + env(safe-area-inset-bottom))}' +
    '#mh-inapp .in{max-width:440px;margin:0 auto}#mh-inapp img{width:64px;height:64px;border-radius:16px;display:block;margin:8px 0 14px}' +
    '#mh-inapp h2{font-size:1.3rem;margin:0 0 8px;letter-spacing:-.02em}#mh-inapp p{margin:0 0 12px;color:#4b5058;font-size:.94rem}' +
    '#mh-inapp .bx{background:#fff;border-radius:18px;padding:16px;margin:14px 0;box-shadow:0 1px 2px rgba(16,24,40,.04),0 4px 16px rgba(16,24,40,.06)}' +
    '#mh-inapp .bx b{color:#16181d}#mh-inapp a.b,#mh-inapp button{display:block;width:100%;box-sizing:border-box;text-align:center;border:0;border-radius:14px;padding:14px;font:700 1rem inherit;font-family:inherit;cursor:pointer;text-decoration:none;margin-top:10px}' +
    '#mh-inapp .p{background:#16795f;color:#fff}#mh-inapp .g{background:#eaf3ef;color:#16795f}#mh-inapp .t{background:none;color:#8a8f98;font-weight:500;font-size:.88rem}' +
    '#mh-inapp ol{margin:6px 0 0;padding-left:20px;color:#4b5058;font-size:.92rem}#mh-inapp li{margin:4px 0}';

  function show() {
    if (document.getElementById('mh-inapp')) return;
    var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    var d = document.createElement('div'); d.id = 'mh-inapp'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true');
    d.innerHTML = '<div class="in"><img src="icon.svg" alt="">' +
      '<h2>' + browser + '에서 열어 주세요</h2>' +
      '<p>지금은 ' + where + ' 안의 브라우저로 열렸어요. 여기서는 <b>홈 화면에 앱으로 설치할 수 없고</b>, 남긴 기록이 사라질 수 있어요.</p>' +
      (openHref ? '<a class="b p" id="mh-open" href="' + openHref + '">' + browser + '로 열기</a>' : '') +
      '<div class="bx"><b>버튼이 안 되면</b><ol><li>' + manual + '</li><li>' + browser + '가 열리면 <b>설치 방법</b> 안내를 따라 홈 화면에 추가하세요.</li></ol>' +
      '<button class="g" id="mh-copy">주소 복사하기</button><p style="margin:8px 0 0;font-size:.82rem">복사한 주소를 ' + browser + ' 주소창에 붙여 넣어도 돼요.</p></div>' +
      '<button class="t" id="mh-skip">그냥 여기서 둘러볼게요</button></div>';
    document.body.appendChild(d);
    document.getElementById('mh-copy').onclick = function () {
      var btn = this, done = function () { btn.textContent = '복사했어요. ' + browser + '에 붙여 넣으세요' };
      var fallback = function () { var t = document.createElement('textarea'); t.value = url; t.setAttribute('readonly', ''); t.style.position = 'fixed'; t.style.opacity = '0'; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); done() } catch (e) { btn.textContent = url } t.remove() };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(done, fallback); else fallback();
    };
    document.getElementById('mh-skip').onclick = function () { ss.set('mh-inapp-skip', '1'); d.remove() };
  }
  if (document.body) show(); else document.addEventListener('DOMContentLoaded', show);
})();
