import { Html, Head, Main, NextScript } from 'next/document';
import { APPLE_SPLASH_SCREENS } from '@/lib/appleSplashScreens';

export default function Document() {
  return (
    <Html lang="pt-BR">
      <Head>
        <link rel="manifest" href="/manifest.webmanifest" />
        <meta name="theme-color" content="#8C3A50" />
        <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
        <link rel="icon" href="/icons/favicon-196.png" type="image/png" sizes="196x196" />

        {/* iOS não lê o manifest para ícone/instalação — precisa das meta tags abaixo */}
        <link rel="apple-touch-icon" href="/icons/apple-icon-180.png" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="apple-mobile-web-app-title" content="Petalle" />
        {APPLE_SPLASH_SCREENS.map((screen) => (
          <link key={screen.href} rel="apple-touch-startup-image" href={screen.href} media={screen.media} />
        ))}
      </Head>
      <body>
        <Main />
        <NextScript />
      </body>
    </Html>
  );
}
