import styles from './Landing.module.css';

const FEATURES = [
  { icon: '▦', title: 'Categorias', desc: 'Entradas e saídas por tipo de serviço' },
  { icon: '◔', title: 'Clientes', desc: 'Cadastro simples com histórico' },
  { icon: '◷', title: 'Venda a prazo', desc: 'Fiado com vencimento e status' },
  { icon: '◆', title: 'Seus dados', desc: 'Login e senha protegidos' },
];

export default function FeatureCards() {
  return (
    <div className={styles.feats}>
      {FEATURES.map((feature) => (
        <div key={feature.title} className={styles.feat}>
          <div className={styles.icon}>{feature.icon}</div>
          <div className={styles.title}>{feature.title}</div>
          <div className={styles.desc}>{feature.desc}</div>
        </div>
      ))}
    </div>
  );
}
