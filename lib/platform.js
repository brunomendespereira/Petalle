// iPadOS 13+ se identifica como "Macintosh" no user agent, então a forma
// confiável de detectar iPad é: plataforma Mac + suporte a toque.
function isIOS({ userAgent, platform, maxTouchPoints }) {
  if (/iPhone|iPad|iPod/.test(userAgent)) return true;
  return platform === 'MacIntel' && maxTouchPoints > 1;
}

function isAndroid({ userAgent }) {
  return /Android/.test(userAgent);
}

export function detectPlatform({
  userAgent = '',
  platform = '',
  maxTouchPoints = 0,
  matchesStandaloneDisplayMode = false,
  navigatorStandalone = false,
} = {}) {
  const input = { userAgent, platform, maxTouchPoints };

  let os = 'desktop';
  if (isIOS(input)) os = 'ios';
  else if (isAndroid(input)) os = 'android';

  return {
    os,
    isStandalone: Boolean(matchesStandaloneDisplayMode || navigatorStandalone),
  };
}
