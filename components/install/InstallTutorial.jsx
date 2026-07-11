import Button from '@/components/ui/Button';
import styles from './InstallTutorial.module.css';

function IconePreview() {
  return (
    <div className={styles.iconPreview}>
      <img src="/icons/apple-icon-180.png" alt="" />
      <p>Pronto! Esse ícone aparece na sua tela inicial, junto dos seus outros apps.</p>
    </div>
  );
}

function InstrucoesIOS() {
  return (
    <>
      <ol className={styles.steps}>
        <li>
          Toque no ícone de compartilhar <span className={styles.icon}>⬆️</span> na barra do
          Safari.
        </li>
        <li>
          Role e toque em <strong>&quot;Adicionar à Tela de Início&quot;</strong>.
        </li>
        <li>Toque em &quot;Adicionar&quot;.</li>
      </ol>
      <IconePreview />
    </>
  );
}

function InstrucoesAndroid({ canPromptInstall, promptInstall }) {
  if (canPromptInstall) {
    return (
      <>
        <p>Instale o Petalle para acessar seu caixa direto da tela inicial, mesmo offline.</p>
        <Button fullWidth onClick={promptInstall}>
          Instalar agora
        </Button>
        <IconePreview />
      </>
    );
  }

  return (
    <>
      <ol className={styles.steps}>
        <li>Toque no menu ⋮ do navegador.</li>
        <li>
          Escolha <strong>&quot;Instalar app&quot;</strong> ou &quot;Adicionar à tela inicial&quot;.
        </li>
      </ol>
      <IconePreview />
    </>
  );
}

function InstrucoesDesktop() {
  return (
    <p>
      O Petalle é otimizado para celular. No computador, procure o ícone de instalação na barra de
      endereço do seu navegador (Chrome ou Edge) para instalar o app.
    </p>
  );
}

const INSTRUCOES_POR_SO = {
  ios: InstrucoesIOS,
  android: InstrucoesAndroid,
  desktop: InstrucoesDesktop,
};

export default function InstallTutorial({ os, canPromptInstall, promptInstall, onSkip }) {
  const Instrucoes = INSTRUCOES_POR_SO[os] ?? InstrucoesDesktop;

  return (
    <div className={styles.wrapper}>
      <div className={styles.box}>
        <div className={styles.brand}>Petalle</div>
        <p className={styles.subtitle}>
          Instale o app para acessar seu caixa rapidinho — funciona até sem internet.
        </p>
        <div className={styles.card}>
          <Instrucoes canPromptInstall={canPromptInstall} promptInstall={promptInstall} />
        </div>
        <button type="button" className={styles.skip} onClick={onSkip}>
          Continuar no navegador
        </button>
      </div>
    </div>
  );
}
